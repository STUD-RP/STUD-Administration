import { call, ORPCError } from "@orpc/server"
import assert from "node:assert/strict"
import { describe, it } from "bun:test"
import { getAccountingEntryEventTest, handleEventsTest } from "../../../_test/eventUtils.ts"
import type { ApiInputs } from "../../../_test/utils.ts"
import { createAssociationTest, createAuthTest, getTestContext } from "../../../_test/utils.ts"
import { apiRouter } from "../../router.ts"

const QUERY = { accountingFrom: "2026-11-01", accountingTo: "2026-11-30" } as const

describe("association.getAccountingSummary", () => {
  it('should return "UNAUTHORIZED" when no authorization header is provided', async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const input: ApiInputs["association"]["getAccountingSummary"] = {
      params: { id: cnamus.id },
      headers: {},
      query: QUERY,
    }
    const context = getTestContext(input.headers)

    // Act - When
    const output = call(apiRouter.association.getAccountingSummary, input, { context })

    // Assert - Then
    const expected = new ORPCError("UNAUTHORIZED")
    await assert.rejects(output, expected)
  })

  for (const role of ["superAdministrator", "associationAdministrator"] as const) {
    it(`should return the totals of each journal, both days of the period included, to a "${role}" who manages the association`, async () => {
      // Arrange - Given
      const cnamus = await createAssociationTest("CNAMUS")
      await createAssociationTest("ADECAWEB")
      const alice = await createAuthTest({
        role,
        associationIds: role === "superAdministrator" ? [] : [cnamus.id],
      })
      await handleEventsTest([
        getAccountingEntryEventTest({ date: "2026-10-31", totalDebitCents: 1 }),
        getAccountingEntryEventTest({ date: "2026-11-01", totalDebitCents: 10_00 }),
        getAccountingEntryEventTest({ date: "2026-11-30", totalDebitCents: 5_00 }),
        getAccountingEntryEventTest({
          date: "2026-11-15",
          journal: "ENCAISSEMENT",
          totalDebitCents: 72_00,
        }),
        getAccountingEntryEventTest({ date: "2026-12-01", totalDebitCents: 1 }),
        getAccountingEntryEventTest({ association: "adecaweb", totalDebitCents: 1 }),
      ])
      const input: ApiInputs["association"]["getAccountingSummary"] = {
        params: { id: cnamus.id },
        headers: { authorization: alice.authorization },
        query: QUERY,
      }
      const context = getTestContext(input.headers)

      // Act - When
      const output = await call(apiRouter.association.getAccountingSummary, input, { context })

      // Assert - Then
      const expected = {
        byJournal: [
          { journal: "sale", entriesCount: 2, totalDebit: { cents: 15_00, currency: "EUR" } },
          {
            journal: "customerPayment",
            entriesCount: 1,
            totalDebit: { cents: 72_00, currency: "EUR" },
          },
        ],
      }
      assert.deepEqual(output, expected)
    })
  }

  it('should return "NOT_FOUND" to an association administrator for an association only assigned to another user', async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const adecaweb = await createAssociationTest("ADECAWEB")
    const alice = await createAuthTest({ associationIds: [cnamus.id] })
    await createAuthTest({ associationIds: [adecaweb.id] })
    const input: ApiInputs["association"]["getAccountingSummary"] = {
      params: { id: adecaweb.id },
      headers: { authorization: alice.authorization },
      query: QUERY,
    }
    const context = getTestContext(input.headers)

    // Act - When
    const output = call(apiRouter.association.getAccountingSummary, input, { context })

    // Assert - Then
    const expected = new ORPCError("NOT_FOUND", {
      message: `Association "${adecaweb.id}" does not exist.`,
    })
    await assert.rejects(output, expected)
  })
})
