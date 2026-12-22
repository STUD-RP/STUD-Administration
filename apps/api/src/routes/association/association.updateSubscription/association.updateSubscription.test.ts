import { call, ORPCError } from "@orpc/server"
import type { Association, AssociationSubscription } from "@repo/models/Association"
import crypto from "node:crypto"
import assert from "node:assert/strict"
import { describe, it } from "bun:test"
import type { ApiInputs, CreateAuthTestOutput } from "../../../_test/utils.ts"
import {
  ASSOCIATION_SUBSCRIPTION_TEST,
  createAssociationTest,
  createAuthTest,
  getHistoryTest,
  getTestContext,
  runQueuedJobsTest,
} from "../../../_test/utils.ts"
import { GatewayFakeClient } from "../../../tools/gatewayClient/GatewayFakeClient.ts"
import { apiRouter } from "../../router.ts"

const SUBSCRIPTION_UPDATED = {
  status: "suspended",
  commissionRate: 0.0375,
  hostingFee: { cents: 80_50, currency: "EUR" },
} as const satisfies AssociationSubscription

const getAssociation = async (
  user: CreateAuthTestOutput,
  associationId: Association["id"],
): Promise<Association> => {
  const input: ApiInputs["association"]["get"] = {
    params: { id: associationId },
    headers: { authorization: user.authorization },
  }
  return await call(apiRouter.association.get, input, { context: getTestContext(input.headers) })
}

describe("association.updateSubscription", () => {
  it('should return "UNAUTHORIZED" when no authorization header is provided', async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const input: ApiInputs["association"]["updateSubscription"] = {
      params: { id: cnamus.id },
      body: SUBSCRIPTION_UPDATED,
      headers: {},
    }
    const context = getTestContext(input.headers)

    // Act - When
    const output = call(apiRouter.association.updateSubscription, input, { context })

    // Assert - Then
    const expected = new ORPCError("UNAUTHORIZED")
    await assert.rejects(output, expected)
  })

  it('should return "FORBIDDEN" to an association administrator for their own association, and update nothing', async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const alice = await createAuthTest({ associationIds: [cnamus.id] })
    const input: ApiInputs["association"]["updateSubscription"] = {
      params: { id: cnamus.id },
      body: SUBSCRIPTION_UPDATED,
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)
    const association = await getAssociation(alice, cnamus.id)

    // Act - When
    const output = call(apiRouter.association.updateSubscription, input, { context })

    // Assert - Then
    const expected = new ORPCError("FORBIDDEN", {
      message: 'Only a "superAdministrator" updates the subscription of associations.',
    })
    await assert.rejects(output, expected)
    const expectedAssociation = association
    assert.deepEqual(await getAssociation(alice, cnamus.id), expectedAssociation)
  })

  it("should update only the subscription, of only the chosen association, for a super administrator", async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const adecaweb = await createAssociationTest("ADECAWEB")
    const alice = await createAuthTest({ role: "superAdministrator" })
    const input: ApiInputs["association"]["updateSubscription"] = {
      params: { id: cnamus.id },
      body: SUBSCRIPTION_UPDATED,
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)
    const associations = [
      await getAssociation(alice, cnamus.id),
      await getAssociation(alice, adecaweb.id),
    ]

    // Act - When
    await call(apiRouter.association.updateSubscription, input, { context })

    // Assert - Then
    const output = [
      await getAssociation(alice, cnamus.id),
      await getAssociation(alice, adecaweb.id),
    ]
    const expected = [{ ...associations[0], ...SUBSCRIPTION_UPDATED }, associations[1]]
    assert.deepEqual(output, expected)
  })

  it("should record only the fields that changed in the history of the association", async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const alice = await createAuthTest({ role: "superAdministrator" })
    const input: ApiInputs["association"]["updateSubscription"] = {
      params: { id: cnamus.id },
      body: { ...SUBSCRIPTION_UPDATED, hostingFee: ASSOCIATION_SUBSCRIPTION_TEST.hostingFee },
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    await call(apiRouter.association.updateSubscription, input, { context })

    // Assert - Then
    const history = await getHistoryTest({
      superAdministrator: alice,
      entityTable: "Association",
      entityId: cnamus.id,
    })
    const output = new Set(history)
    const change = { action: "update", modifiedBy: alice.userId }
    const expected = new Set([
      { ...change, field: "status", oldValue: "active", newValue: "suspended" },
      { ...change, field: "commissionRate", oldValue: 0.045, newValue: 0.0375 },
    ])
    assert.deepEqual(output, expected)
  })

  it('should return "NOT_FOUND" when the association does not exist', async () => {
    // Arrange - Given
    const alice = await createAuthTest({ role: "superAdministrator" })
    const associationId = crypto.randomUUIDv7()
    const input: ApiInputs["association"]["updateSubscription"] = {
      params: { id: associationId },
      body: SUBSCRIPTION_UPDATED,
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    const output = call(apiRouter.association.updateSubscription, input, { context })

    // Assert - Then
    const expected = new ORPCError("NOT_FOUND", {
      message: `Association "${associationId}" does not exist.`,
    })
    await assert.rejects(output, expected)
  })

  it("should publish the subscription to the other services", async () => {
    // Arrange - Given
    const gatewayFakeClient = GatewayFakeClient.fake()
    const cnamus = await createAssociationTest("CNAMUS")
    const alice = await createAuthTest({ role: "superAdministrator" })
    const input: ApiInputs["association"]["updateSubscription"] = {
      params: { id: cnamus.id },
      body: SUBSCRIPTION_UPDATED,
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    await call(apiRouter.association.updateSubscription, input, { context })
    await runQueuedJobsTest()

    // Assert - Then
    const output = gatewayFakeClient.getPublishedEvents().map(({ type, data }) => {
      const commissionRate = "commissionRate" in data ? data.commissionRate : null
      return { type, status: data.status, commissionRate }
    })
    const expected: typeof output = [
      {
        type: "association.updated",
        status: "SUSPENDED",
        commissionRate: SUBSCRIPTION_UPDATED.commissionRate,
      },
    ]
    assert.deepEqual(output, expected)
  })
})
