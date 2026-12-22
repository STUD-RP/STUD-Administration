import { call, ORPCError } from "@orpc/server"
import assert from "node:assert/strict"
import { describe, it } from "bun:test"
import { getPaymentEventTest, handleEventsTest } from "../../../_test/eventUtils.ts"
import type { ApiInputs } from "../../../_test/utils.ts"
import {
  ASSOCIATION_SUBSCRIPTION_TEST,
  createAssociationTest,
  createAuthTest,
  getTestContext,
} from "../../../_test/utils.ts"
import { apiRouter } from "../../router.ts"

const QUERY = { year: 2026 } as const

describe("association.getCommissionSummary", () => {
  it('should return "UNAUTHORIZED" when no authorization header is provided', async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const input: ApiInputs["association"]["getCommissionSummary"] = {
      params: { id: cnamus.id },
      headers: {},
      query: QUERY,
    }
    const context = getTestContext(input.headers)

    // Act - When
    const output = call(apiRouter.association.getCommissionSummary, input, { context })

    // Assert - Then
    const expected = new ORPCError("UNAUTHORIZED")
    await assert.rejects(output, expected)
  })

  for (const role of ["superAdministrator", "associationAdministrator"] as const) {
    it(`should return the commissions of the year to a "${role}" who manages the association`, async () => {
      // Arrange - Given
      const cnamus = await createAssociationTest("CNAMUS")
      await createAssociationTest("ADECAWEB")
      const alice = await createAuthTest({
        role,
        associationIds: role === "superAdministrator" ? [] : [cnamus.id],
      })
      await handleEventsTest([
        getPaymentEventTest({ occurredAt: "2026-09-03T08:00:00Z" }),
        getPaymentEventTest({ occurredAt: "2026-09-04T08:00:00Z" }),
        getPaymentEventTest({
          occurredAt: "2026-11-10T10:42:00Z",
          amountCents: 5_000_00,
          commissionCents: 225_00,
        }),
        getPaymentEventTest({ occurredAt: "2025-11-10T10:42:00Z" }),
        getPaymentEventTest({ association: "adecaweb" }),
      ])
      const input: ApiInputs["association"]["getCommissionSummary"] = {
        params: { id: cnamus.id },
        headers: { authorization: alice.authorization },
        query: QUERY,
      }
      const context = getTestContext(input.headers)

      // Act - When
      const output = await call(apiRouter.association.getCommissionSummary, input, { context })

      // Assert - Then
      const expected = {
        paymentsCount: 3,
        paymentsTotal: { cents: 5_022_00, currency: "EUR" },
        commissions: { cents: 225_98, currency: "EUR" },
        hostingFee: ASSOCIATION_SUBSCRIPTION_TEST.hostingFee,
        hostingFeeDue: { cents: 0, currency: "EUR" },
        byMonth: [
          {
            month: 9,
            paymentsCount: 2,
            paymentsTotal: { cents: 22_00, currency: "EUR" },
            commissions: { cents: 98, currency: "EUR" },
          },
          {
            month: 11,
            paymentsCount: 1,
            paymentsTotal: { cents: 5_000_00, currency: "EUR" },
            commissions: { cents: 225_00, currency: "EUR" },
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
    const input: ApiInputs["association"]["getCommissionSummary"] = {
      params: { id: adecaweb.id },
      headers: { authorization: alice.authorization },
      query: QUERY,
    }
    const context = getTestContext(input.headers)

    // Act - When
    const output = call(apiRouter.association.getCommissionSummary, input, { context })

    // Assert - Then
    const expected = new ORPCError("NOT_FOUND", {
      message: `Association "${adecaweb.id}" does not exist.`,
    })
    await assert.rejects(output, expected)
  })
})
