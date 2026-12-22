import { call, ORPCError } from "@orpc/server"
import type { AssociationSummary } from "@repo/models/Association"
import { PAGINATION_PER_PAGE_DEFAULT } from "@repo/models/Entity"
import { getPaymentYear } from "@repo/models/Payment"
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

const HOSTING_FEE_CENTS = ASSOCIATION_SUBSCRIPTION_TEST.hostingFee.cents
const YEAR = getPaymentYear(new Date())

interface AssociationsWithPayments {
  cnamus: AssociationSummary
  adecaweb: AssociationSummary
}
/** CNAMUS reaches the hosting fee, ADECAWEB does not, and BDE has no payment. */
const createAssociationsWithPayments = async (): Promise<AssociationsWithPayments> => {
  const cnamus = await createAssociationTest("CNAMUS")
  const adecaweb = await createAssociationTest("ADECAWEB")
  await createAssociationTest("BDE")
  const occurredAt = `${YEAR}-02-10T10:42:00Z`
  await handleEventsTest([
    getPaymentEventTest({
      occurredAt,
      amountCents: 5_000_00,
      commissionCents: HOSTING_FEE_CENTS,
    }),
    getPaymentEventTest({ occurredAt, amountCents: 11_00, commissionCents: 49 }),
    getPaymentEventTest({
      occurredAt,
      association: "adecaweb",
      amountCents: 20_00,
      commissionCents: 90,
    }),
    getPaymentEventTest({ occurredAt, type: "payment.refunded" }),
  ])
  return { cnamus, adecaweb }
}

describe("association.searchCommissions", () => {
  it('should return "UNAUTHORIZED" when no authorization header is provided', async () => {
    // Arrange - Given
    const input: ApiInputs["association"]["searchCommissions"] = {
      headers: {},
      query: { year: YEAR },
    }
    const context = getTestContext(input.headers)

    // Act - When
    const output = call(apiRouter.association.searchCommissions, input, { context })

    // Assert - Then
    const expected = new ORPCError("UNAUTHORIZED")
    await assert.rejects(output, expected)
  })

  it("should return every association to a super administrator, with the totals of every page", async () => {
    // Arrange - Given
    const { cnamus, adecaweb } = await createAssociationsWithPayments()
    const alice = await createAuthTest({ role: "superAdministrator" })
    const input: ApiInputs["association"]["searchCommissions"] = {
      headers: { authorization: alice.authorization },
      query: { year: YEAR, sortBy: "commissions", sortDirection: "desc", perPage: 2 },
    }
    const context = getTestContext(input.headers)

    // Act - When
    const output = await call(apiRouter.association.searchCommissions, input, { context })

    // Assert - Then
    const expected = {
      items: [
        {
          ...cnamus,
          status: "active",
          paymentsCount: 2,
          paymentsTotal: { cents: 5_011_00, currency: "EUR" },
          commissions: { cents: HOSTING_FEE_CENTS + 49, currency: "EUR" },
          hostingFeeDue: { cents: 0, currency: "EUR" },
        },
        {
          ...adecaweb,
          status: "active",
          paymentsCount: 1,
          paymentsTotal: { cents: 20_00, currency: "EUR" },
          commissions: { cents: 90, currency: "EUR" },
          hostingFeeDue: { cents: HOSTING_FEE_CENTS, currency: "EUR" },
        },
      ],
      totalItems: 3,
      perPage: 2,
      totals: {
        paymentsCount: 3,
        paymentsTotal: { cents: 5_031_00, currency: "EUR" },
        commissions: { cents: HOSTING_FEE_CENTS + 1_39, currency: "EUR" },
        hostingFeeDue: { cents: 2 * HOSTING_FEE_CENTS, currency: "EUR" },
      },
    }
    assert.deepEqual(output, expected)
  })

  it("should return to an association administrator only the associations assigned to them, and their totals", async () => {
    // Arrange - Given
    const { cnamus, adecaweb } = await createAssociationsWithPayments()
    const alice = await createAuthTest({ associationIds: [adecaweb.id] })
    await createAuthTest({ associationIds: [cnamus.id] })
    const input: ApiInputs["association"]["searchCommissions"] = {
      headers: { authorization: alice.authorization },
      query: { year: YEAR },
    }
    const context = getTestContext(input.headers)

    // Act - When
    const output = await call(apiRouter.association.searchCommissions, input, { context })

    // Assert - Then
    const totals = {
      paymentsCount: 1,
      paymentsTotal: { cents: 20_00, currency: "EUR" },
      commissions: { cents: 90, currency: "EUR" },
      hostingFeeDue: { cents: HOSTING_FEE_CENTS, currency: "EUR" },
    }
    const expected = {
      items: [{ ...adecaweb, status: "active", ...totals }],
      totalItems: 1,
      perPage: PAGINATION_PER_PAGE_DEFAULT,
      totals,
    }
    assert.deepEqual(output, expected)
  })

  for (const [description, query, expected] of [
    ["sorted by name by default", {}, ["ADECAWEB", "BDE", "CNAMUS"]],
    ["of the searched name", { query: "cna" }, ["CNAMUS"]],
    ["sorted by number of payments", { sortBy: "paymentsCount" }, ["BDE", "ADECAWEB", "CNAMUS"]],
    ["sorted by amount", { sortBy: "paymentsTotal" }, ["BDE", "ADECAWEB", "CNAMUS"]],
  ] as const) {
    it(`should return the associations ${description}`, async () => {
      // Arrange - Given
      await createAssociationsWithPayments()
      const alice = await createAuthTest({ role: "superAdministrator" })
      const input: ApiInputs["association"]["searchCommissions"] = {
        headers: { authorization: alice.authorization },
        query: { year: YEAR, ...query },
      }
      const context = getTestContext(input.headers)

      // Act - When
      const { items } = await call(apiRouter.association.searchCommissions, input, { context })

      // Assert - Then
      const output = items.map(({ name }) => {
        return name
      })
      assert.deepEqual(output, expected)
    })
  }

  it("should leave out an association created after the year, unless it has a payment in that year", async () => {
    // Arrange - Given
    const yearBeforeCreation = YEAR - 1
    const cnamus = await createAssociationTest("CNAMUS")
    await createAssociationTest("ADECAWEB")
    await handleEventsTest([
      getPaymentEventTest({ occurredAt: `${yearBeforeCreation}-06-01T10:00:00Z` }),
    ])
    const alice = await createAuthTest({ role: "superAdministrator" })
    const input: ApiInputs["association"]["searchCommissions"] = {
      headers: { authorization: alice.authorization },
      query: { year: yearBeforeCreation },
    }
    const context = getTestContext(input.headers)

    // Act - When
    const { items } = await call(apiRouter.association.searchCommissions, input, { context })

    // Assert - Then
    const output = items.map(({ id }) => {
      return id
    })
    const expected = [cnamus.id]
    assert.deepEqual(output, expected)
  })
})
