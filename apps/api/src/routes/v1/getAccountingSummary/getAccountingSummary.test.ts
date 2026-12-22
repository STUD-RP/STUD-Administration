import { calculateSum } from "@repo/utils/math"
import crypto from "node:crypto"
import assert from "node:assert/strict"
import { describe, it } from "bun:test"
import { getAccountingEntryEventTest } from "../../../_test/eventUtils.ts"
import { createAssociationTest } from "../../../_test/utils.ts"
import {
  CALLER_STUDRP_ADMIN,
  getAssociationCaller,
  getServiceCaller,
  receiveEventsTest,
  requestV1Test,
} from "../_test/utils.ts"

const PATH = "/v1/associations/cnamus/accounting-summary"
const ROUTE = { method: "GET", path: PATH } as const

describe("getAccountingSummary", () => {
  for (const [description, caller] of [
    ["a student of the association", getAssociationCaller("cnamus", "STUDENT")],
    ["a board member of another association", getAssociationCaller("adecaweb", "BUREAU")],
    ["another service", getServiceCaller("back")],
  ] as const) {
    it(`should answer 403 to ${description}`, async () => {
      // Arrange - Given
      await createAssociationTest("CNAMUS")

      // Act - When
      const { status: output } = await requestV1Test({ ...ROUTE, caller })

      // Assert - Then
      const expected = 403
      assert.strictEqual(output, expected)
    })
  }

  for (const [description, caller] of [
    ["a board member of the association", getAssociationCaller("cnamus", "BUREAU")],
    ["the team of STUD'RP", CALLER_STUDRP_ADMIN],
  ] as const) {
    it(`should answer the totals of each journal with an entry to ${description}`, async () => {
      // Arrange - Given
      await createAssociationTest("CNAMUS")
      await createAssociationTest("ADECAWEB")
      await receiveEventsTest([
        getAccountingEntryEventTest({ journal: "VENTE", totalDebitCents: 50 }),
        getAccountingEntryEventTest({ journal: "VENTE", totalDebitCents: 72_00 }),
        getAccountingEntryEventTest({ journal: "ACHAT", totalDebitCents: 16_80 }),
        getAccountingEntryEventTest({ association: "adecaweb", totalDebitCents: 1_00 }),
      ])

      // Act - When
      const output = await requestV1Test({ ...ROUTE, caller })

      // Assert - Then
      const expected = {
        status: 200,
        body: {
          entriesCount: 3,
          byJournal: [
            { journal: "ACHAT", entriesCount: 1, totalDebitCents: 16_80 },
            { journal: "VENTE", entriesCount: 2, totalDebitCents: 72_50 },
          ],
        },
      }
      assert.deepEqual(output, expected)
    })
  }

  it("should add up the lines of an entry that does not tell its total", async () => {
    // Arrange - Given
    await createAssociationTest("CNAMUS")
    await receiveEventsTest([getAccountingEntryEventTest({ linesDebitCents: [10_00, 0, 2_50] })])

    // Act - When
    const { body } = await requestV1Test({ ...ROUTE, caller: CALLER_STUDRP_ADMIN })

    // Assert - Then
    const output = body
    const expected = {
      entriesCount: 1,
      byJournal: [{ journal: "VENTE", entriesCount: 1, totalDebitCents: 12_50 }],
    }
    assert.deepEqual(output, expected)
  })

  it("should count an entry once, even when it is told twice", async () => {
    // Arrange - Given
    await createAssociationTest("CNAMUS")
    const entryId = crypto.randomUUIDv7()
    await receiveEventsTest([
      getAccountingEntryEventTest({ entryId }),
      getAccountingEntryEventTest({ entryId }),
    ])

    // Act - When
    const { body } = await requestV1Test({ ...ROUTE, caller: CALLER_STUDRP_ADMIN })

    // Assert - Then
    const { entriesCount: output } = body as { entriesCount: number }
    const expected = 1
    assert.strictEqual(output, expected)
  })

  for (const [description, period, expected] of [
    [
      "from the day it starts on",
      { from: "2026-11-01T00:00:00+01:00" },
      ["2026-11-01", "2026-11-30", "2026-12-01"],
    ],
    [
      "up to the day before the one it ends on",
      { to: "2026-12-01T00:00:00+01:00" },
      ["2026-10-31", "2026-11-01", "2026-11-30"],
    ],
    [
      "between both days",
      { from: "2026-11-01T00:00:00+01:00", to: "2026-12-01T00:00:00+01:00" },
      ["2026-11-01", "2026-11-30"],
    ],
    [
      "of the days in Paris, when it is given in UTC",
      { from: "2026-10-31T23:00:00Z", to: "2026-11-30T23:00:00Z" },
      ["2026-11-01", "2026-11-30"],
    ],
  ] as const) {
    it(`should count the entries of a period ${description}`, async () => {
      // Arrange - Given
      await createAssociationTest("CNAMUS")
      const centsByDate = {
        "2026-10-31": 1,
        "2026-11-01": 10,
        "2026-11-30": 100,
        "2026-12-01": 1_000,
      }
      await receiveEventsTest(
        Object.entries(centsByDate).map(([date, totalDebitCents]) => {
          return getAccountingEntryEventTest({ date, totalDebitCents })
        }),
      )
      const search = new URLSearchParams(period)

      // Act - When
      const { body } = await requestV1Test({
        ...ROUTE,
        path: `${PATH}?${search.toString()}`,
        caller: CALLER_STUDRP_ADMIN,
      })

      // Assert - Then
      const { byJournal } = body as { byJournal: Array<{ totalDebitCents: number }> }
      const output = byJournal[0]?.totalDebitCents
      const expectedCents = calculateSum(
        expected.map((date) => {
          return centsByDate[date]
        }),
      )
      assert.strictEqual(output, expectedCents)
    })
  }

  it("should answer 400 when a bound of the period is not a date and time", async () => {
    // Arrange - Given
    await createAssociationTest("CNAMUS")
    const input = { ...ROUTE, path: `${PATH}?from=2026-11-01`, caller: CALLER_STUDRP_ADMIN }

    // Act - When
    const { status: output } = await requestV1Test(input)

    // Assert - Then
    const expected = 400
    assert.strictEqual(output, expected)
  })

  it("should answer 404 for an association that does not exist", async () => {
    // Arrange - Given

    // Act - When
    const { status: output } = await requestV1Test({ ...ROUTE, caller: CALLER_STUDRP_ADMIN })

    // Assert - Then
    const expected = 404
    assert.strictEqual(output, expected)
  })
})
