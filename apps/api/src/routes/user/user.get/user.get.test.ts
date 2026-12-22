import { call, ORPCError } from "@orpc/server"
import crypto from "node:crypto"
import assert from "node:assert/strict"
import { describe, it } from "bun:test"
import type { ApiInputs } from "../../../_test/utils.ts"
import {
  createAssociationTest,
  createAuthTest,
  createClassicUserTest,
  getTestContext,
} from "../../../_test/utils.ts"
import { apiRouter } from "../../router.ts"

describe("user.get", () => {
  it('should return "UNAUTHORIZED" when no authorization header is provided', async () => {
    // Arrange - Given
    const bob = await createClassicUserTest({ password: "password-test" })
    const input: ApiInputs["user"]["get"] = { params: { id: bob.userId }, headers: {} }
    const context = getTestContext(input.headers)

    // Act - When
    const output = call(apiRouter.user.get, input, { context })

    // Assert - Then
    const expected = new ORPCError("UNAUTHORIZED")
    await assert.rejects(output, expected)
  })

  it("should return any user with all their associations to a super administrator", async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const adecaweb = await createAssociationTest("ADECAWEB")
    const alice = await createAuthTest({ displayName: "Alice", role: "superAdministrator" })
    const bob = await createClassicUserTest({
      password: "password-test",
      displayName: "Bob",
      associationIds: [cnamus.id, adecaweb.id],
    })
    const input: ApiInputs["user"]["get"] = {
      params: { id: bob.userId },
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    const output = await call(apiRouter.user.get, input, { context })

    // Assert - Then
    const expected = {
      id: bob.userId,
      displayName: "Bob",
      email: bob.email,
      role: "associationAdministrator",
      associations: [adecaweb, cnamus],
    }
    assert.deepEqual(output, expected)
  })

  it("should return to an association administrator a user of their associations, with only their associations", async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const adecaweb = await createAssociationTest("ADECAWEB")
    const alice = await createAuthTest({ displayName: "Alice", associationIds: [cnamus.id] })
    const bob = await createClassicUserTest({
      password: "password-test",
      displayName: "Bob",
      associationIds: [cnamus.id, adecaweb.id],
    })
    const input: ApiInputs["user"]["get"] = {
      params: { id: bob.userId },
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    const output = (await call(apiRouter.user.get, input, { context })).associations

    // Assert - Then
    const expected = [cnamus]
    assert.deepEqual(output, expected)
  })

  it('should return "NOT_FOUND" to an association administrator for a user outside their associations', async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const adecaweb = await createAssociationTest("ADECAWEB")
    const alice = await createAuthTest({ displayName: "Alice", associationIds: [cnamus.id] })
    const bob = await createClassicUserTest({
      password: "password-test",
      displayName: "Bob",
      associationIds: [adecaweb.id],
    })
    const input: ApiInputs["user"]["get"] = {
      params: { id: bob.userId },
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    const output = call(apiRouter.user.get, input, { context })

    // Assert - Then
    const expected = new ORPCError("NOT_FOUND", { message: `User "${bob.userId}" does not exist.` })
    await assert.rejects(output, expected)
  })

  it('should return "NOT_FOUND" when the user does not exist', async () => {
    // Arrange - Given
    const alice = await createAuthTest({ displayName: "Alice", role: "superAdministrator" })
    const userId = crypto.randomUUIDv7()
    const input: ApiInputs["user"]["get"] = {
      params: { id: userId },
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    const output = call(apiRouter.user.get, input, { context })

    // Assert - Then
    const expected = new ORPCError("NOT_FOUND", { message: `User "${userId}" does not exist.` })
    await assert.rejects(output, expected)
  })
})
