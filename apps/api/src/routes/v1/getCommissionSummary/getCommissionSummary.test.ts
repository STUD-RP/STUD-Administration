import crypto from "node:crypto"
import assert from "node:assert/strict"
import { describe, it } from "bun:test"
import { getPaymentEventTest } from "../../../_test/eventUtils.ts"
import { ASSOCIATION_SUBSCRIPTION_TEST, createAssociationTest } from "../../../_test/utils.ts"
import {
  CALLER_STUDRP_ADMIN,
  getAssociationCaller,
  getServiceCaller,
  receiveEventsTest,
  requestV1Test,
} from "../_test/utils.ts"

const PATH = "/v1/associations/cnamus/commissions"
const ROUTE = { method: "GET", path: `${PATH}?year=2026` } as const

const HOSTING_FEE_CENTS = ASSOCIATION_SUBSCRIPTION_TEST.hostingFee.cents
const SUMMARY_EMPTY = {
  year: 2026,
  transactionsCount: 0,
  transactionsTotalCents: 0,
  commissionsCents: 0,
  hostingFeeCents: HOSTING_FEE_CENTS,
  hostingFeeDueCents: HOSTING_FEE_CENTS,
  byMonth: [],
}

describe("getCommissionSummary", () => {
  for (const [description, caller] of [
    ["a student of the association", getAssociationCaller("cnamus", "STUDENT")],
    ["a board member of another association", getAssociationCaller("adecaweb", "BUREAU")],
    ["another service", getServiceCaller("money")],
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
    ["a board member of the association", getAssociationCaller("cnamus", "BUREAU", "STUDENT")],
    ["the team of STUD'RP", CALLER_STUDRP_ADMIN],
  ] as const) {
    it(`should answer the totals of the year and of each month with a payment to ${description}`, async () => {
      // Arrange - Given
      await createAssociationTest("CNAMUS")
      await createAssociationTest("ADECAWEB")
      await receiveEventsTest([
        getPaymentEventTest({ occurredAt: "2026-09-03T08:00:00Z" }),
        getPaymentEventTest({
          occurredAt: "2026-11-10T10:42:00Z",
          amountCents: 50_00,
          commissionCents: 2_25,
        }),
        getPaymentEventTest({
          occurredAt: "2026-11-21T20:00:00Z",
          amountCents: 1_00,
          commissionCents: 4,
        }),
        getPaymentEventTest({ association: "adecaweb" }),
      ])

      // Act - When
      const output = await requestV1Test({ ...ROUTE, caller })

      // Assert - Then
      const expected = {
        status: 200,
        body: {
          year: 2026,
          transactionsCount: 3,
          transactionsTotalCents: 62_00,
          commissionsCents: 2_78,
          hostingFeeCents: HOSTING_FEE_CENTS,
          hostingFeeDueCents: HOSTING_FEE_CENTS,
          byMonth: [
            { month: "2026-09", transactionsTotalCents: 11_00, commissionsCents: 49 },
            { month: "2026-11", transactionsTotalCents: 51_00, commissionsCents: 2_29 },
          ],
        },
      }
      assert.deepEqual(output, expected)
    })
  }

  it("should keep the commission of each payment as it was split, whatever the commission rate is now", async () => {
    // Arrange - Given
    await createAssociationTest("CNAMUS", { commissionRate: 0.5 })
    const commissionCents = 45
    await receiveEventsTest([getPaymentEventTest({ amountCents: 10_00, commissionCents })])

    // Act - When
    const { body } = await requestV1Test({ ...ROUTE, caller: CALLER_STUDRP_ADMIN })

    // Assert - Then
    const { commissionsCents: output } = body as { commissionsCents: number }
    const expected = commissionCents
    assert.strictEqual(output, expected)
  })

  const paymentId = crypto.randomUUIDv7()
  const succeeded = getPaymentEventTest({ paymentId })
  const refunded = getPaymentEventTest({
    type: "payment.refunded",
    paymentId,
    occurredAt: "2026-12-01T09:00:00Z",
  })
  const succeededAgain = getPaymentEventTest({ paymentId })
  for (const [description, events] of [
    ["after its payment", [succeeded, refunded]],
    ["before its payment", [refunded, succeeded]],
    ["between two events of its payment", [succeeded, refunded, succeededAgain]],
    ["without its payment", [refunded]],
  ] as const) {
    it(`should count nothing of a refunded payment, when the refund arrives ${description}`, async () => {
      // Arrange - Given
      await createAssociationTest("CNAMUS")
      await receiveEventsTest(events)

      // Act - When
      const output = await requestV1Test({ ...ROUTE, caller: CALLER_STUDRP_ADMIN })

      // Assert - Then
      const expected = { status: 200, body: SUMMARY_EMPTY }
      assert.deepEqual(output, expected)
    })
  }

  it("should count a payment once, even when it is told twice", async () => {
    // Arrange - Given
    await createAssociationTest("CNAMUS")
    await receiveEventsTest([succeeded, succeededAgain])

    // Act - When
    const { body } = await requestV1Test({ ...ROUTE, caller: CALLER_STUDRP_ADMIN })

    // Assert - Then
    const { transactionsCount: output } = body as { transactionsCount: number }
    const expected = 1
    assert.strictEqual(output, expected)
  })

  for (const [description, occurredAt, year, month] of [
    ["last instant of 2025", "2025-12-31T22:59:59.999Z", 2025, "2025-12"],
    ["first instant of 2026", "2025-12-31T23:00:00.000Z", 2026, "2026-01"],
    ["first instant of a month of summer time", "2026-06-30T22:00:00.000Z", 2026, "2026-07"],
  ] as const) {
    it(`should count a payment of the ${description} in Paris in the month "${month}" of ${year}`, async () => {
      // Arrange - Given
      await createAssociationTest("CNAMUS")
      await receiveEventsTest([getPaymentEventTest({ occurredAt })])

      // Act - When
      const responses = await Promise.all(
        [2025, 2026].map(async (yearRequested) => {
          return await requestV1Test({
            ...ROUTE,
            path: `${PATH}?year=${yearRequested}`,
            caller: CALLER_STUDRP_ADMIN,
          })
        }),
      )

      // Assert - Then
      const output = responses.flatMap(({ body }) => {
        const summary = body as { year: number; byMonth: Array<{ month: string }> }
        return summary.byMonth.map((summaryMonth) => {
          return { year: summary.year, month: summaryMonth.month }
        })
      })
      const expected = [{ year, month }]
      assert.deepEqual(output, expected)
    })
  }

  for (const [description, commissionCents, expected] of [
    ["the whole hosting fee, one cent below it", HOSTING_FEE_CENTS - 1, HOSTING_FEE_CENTS],
    ["no hosting fee, once they reach it", HOSTING_FEE_CENTS, 0],
  ] as const) {
    it(`should ask ${description}`, async () => {
      // Arrange - Given
      await createAssociationTest("CNAMUS")
      await receiveEventsTest([getPaymentEventTest({ amountCents: 5_000_00, commissionCents })])

      // Act - When
      const { body } = await requestV1Test({ ...ROUTE, caller: CALLER_STUDRP_ADMIN })

      // Assert - Then
      const { hostingFeeDueCents: output } = body as { hostingFeeDueCents: number }
      assert.strictEqual(output, expected)
    })
  }

  for (const search of ["", "?year=", "?year=abc", "?year=2026.5", "?year=0"] as const) {
    it(`should answer 400 without a valid year, for "${search}"`, async () => {
      // Arrange - Given
      await createAssociationTest("CNAMUS")
      const input = { ...ROUTE, path: `${PATH}${search}`, caller: CALLER_STUDRP_ADMIN }

      // Act - When
      const { status: output } = await requestV1Test(input)

      // Assert - Then
      const expected = 400
      assert.strictEqual(output, expected)
    })
  }

  it("should answer 404 for an association that does not exist", async () => {
    // Arrange - Given

    // Act - When
    const { status: output } = await requestV1Test({ ...ROUTE, caller: CALLER_STUDRP_ADMIN })

    // Assert - Then
    const expected = 404
    assert.strictEqual(output, expected)
  })
})
