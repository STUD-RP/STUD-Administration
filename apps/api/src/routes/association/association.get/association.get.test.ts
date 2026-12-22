import { call, ORPCError } from "@orpc/server"
import { ASSOCIATION_CNAMUS_MOCK } from "@repo/models/mock/Association"
import crypto from "node:crypto"
import assert from "node:assert/strict"
import { describe, it } from "bun:test"
import type { ApiInputs } from "../../../_test/utils.ts"
import { createAssociationTest, createAuthTest, getTestContext } from "../../../_test/utils.ts"
import { apiRouter } from "../../router.ts"

describe("association.get", () => {
  it('should return "UNAUTHORIZED" when no authorization header is provided', async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const input: ApiInputs["association"]["get"] = { params: { id: cnamus.id }, headers: {} }
    const context = getTestContext(input.headers)

    // Act - When
    const output = call(apiRouter.association.get, input, { context })

    // Assert - Then
    const expected = new ORPCError("UNAUTHORIZED")
    await assert.rejects(output, expected)
  })

  it("should return any association with its settings to a super administrator", async () => {
    // Arrange - Given
    const { siret, address, bankAccount } = ASSOCIATION_CNAMUS_MOCK
    const cnamus = await createAssociationTest("CNAMUS", { siret, address, bankAccount })
    const alice = await createAuthTest({ role: "superAdministrator" })
    const input: ApiInputs["association"]["get"] = {
      params: { id: cnamus.id },
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    const output = await call(apiRouter.association.get, input, { context })

    // Assert - Then
    const expected = { id: cnamus.id, name: "CNAMUS", siret, address, bankAccount }
    assert.deepEqual(output, expected)
  })

  it("should return to an association administrator an association assigned to them", async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const alice = await createAuthTest({ associationIds: [cnamus.id] })
    const input: ApiInputs["association"]["get"] = {
      params: { id: cnamus.id },
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    const output = await call(apiRouter.association.get, input, { context })

    // Assert - Then
    const expected = {
      id: cnamus.id,
      name: "CNAMUS",
      siret: null,
      address: null,
      bankAccount: null,
    }
    assert.deepEqual(output, expected)
  })

  it('should return "NOT_FOUND" to an association administrator for an association only assigned to another user', async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const adecaweb = await createAssociationTest("ADECAWEB")
    const alice = await createAuthTest({ associationIds: [cnamus.id] })
    await createAuthTest({ associationIds: [adecaweb.id] })
    const input: ApiInputs["association"]["get"] = {
      params: { id: adecaweb.id },
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    const output = call(apiRouter.association.get, input, { context })

    // Assert - Then
    const expected = new ORPCError("NOT_FOUND", {
      message: `Association "${adecaweb.id}" does not exist.`,
    })
    await assert.rejects(output, expected)
  })

  it('should return "NOT_FOUND" when the association does not exist', async () => {
    // Arrange - Given
    const alice = await createAuthTest({ role: "superAdministrator" })
    const associationId = crypto.randomUUIDv7()
    const input: ApiInputs["association"]["get"] = {
      params: { id: associationId },
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    const output = call(apiRouter.association.get, input, { context })

    // Assert - Then
    const expected = new ORPCError("NOT_FOUND", {
      message: `Association "${associationId}" does not exist.`,
    })
    await assert.rejects(output, expected)
  })
})
