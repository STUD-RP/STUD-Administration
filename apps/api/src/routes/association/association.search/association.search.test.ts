import { call, ORPCError } from "@orpc/server"
import assert from "node:assert/strict"
import { describe, it } from "bun:test"
import type { ApiInputs } from "../../../_test/utils.ts"
import { createAssociationTest, createAuthTest, getTestContext } from "../../../_test/utils.ts"
import { apiRouter } from "../../router.ts"

describe("association.search", () => {
  it('should return "UNAUTHORIZED" when no authorization header is provided', async () => {
    // Arrange - Given
    const input: ApiInputs["association"]["search"] = { headers: {} }
    const context = getTestContext(input.headers)

    // Act - When
    const output = call(apiRouter.association.search, input, { context })

    // Assert - Then
    const expected = new ORPCError("UNAUTHORIZED")
    await assert.rejects(output, expected)
  })

  it("should list every association by name to a super administrator", async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const adecaweb = await createAssociationTest("ADECAWEB")
    const alice = await createAuthTest({ role: "superAdministrator" })
    const input: ApiInputs["association"]["search"] = {
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    const output = await call(apiRouter.association.search, input, { context })

    // Assert - Then
    const expected = { items: [adecaweb, cnamus] }
    assert.deepEqual(output, expected)
  })

  it("should only list their own associations to an association administrator", async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    await createAssociationTest("ADECAWEB")
    const bde = await createAssociationTest("BDE")
    const alice = await createAuthTest({ associationIds: [cnamus.id, bde.id] })
    await createAuthTest({ associationIds: [cnamus.id] })
    const input: ApiInputs["association"]["search"] = {
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    const output = await call(apiRouter.association.search, input, { context })

    // Assert - Then
    const expected = { items: [bde, cnamus] }
    assert.deepEqual(output, expected)
  })

  it("should list no association to an association administrator who holds none", async () => {
    // Arrange - Given
    await createAssociationTest("CNAMUS")
    const alice = await createAuthTest()
    const input: ApiInputs["association"]["search"] = {
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    const output = await call(apiRouter.association.search, input, { context })

    // Assert - Then
    const expected = { items: [] }
    assert.deepEqual(output, expected)
  })
})
