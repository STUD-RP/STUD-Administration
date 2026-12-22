import { call, ORPCError } from "@orpc/server"
import assert from "node:assert/strict"
import { describe, it } from "bun:test"
import type { ApiInputs } from "../../../_test/utils.ts"
import { createAssociationTest, createAuthTest, getTestContext } from "../../../_test/utils.ts"
import { apiRouter } from "../../router.ts"

describe("logData.getFilterValues", () => {
  it('should return "UNAUTHORIZED" when no authorization header is provided', async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const input: ApiInputs["logData"]["getFilterValues"] = {
      headers: {},
      query: { entityTable: "Association", entityId: cnamus.id },
    }
    const context = getTestContext(input.headers)

    // Act - When
    const output = call(apiRouter.logData.getFilterValues, input, { context })

    // Assert - Then
    const expected = new ORPCError("UNAUTHORIZED")
    await assert.rejects(output, expected)
  })

  it("should return each changed field and each user behind a change of the entity once", async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const adecaweb = await createAssociationTest("ADECAWEB")
    const alice = await createAuthTest({ displayName: "Alice", role: "superAdministrator" })
    const bob = await createAuthTest({ displayName: "Bob", associationIds: [cnamus.id] })
    const carol = await createAuthTest({ displayName: "Carol", associationIds: [adecaweb.id] })
    const association = { siret: null, address: null, bankAccount: null }
    for (const { user, id, name } of [
      { user: alice, id: cnamus.id, name: "CNAMUS 2" },
      { user: bob, id: cnamus.id, name: "CNAMUS 3" },
      { user: bob, id: cnamus.id, name: "CNAMUS 4" },
      { user: carol, id: adecaweb.id, name: "ADECAWEB 2" },
    ]) {
      const headers = { authorization: user.authorization }
      await call(
        apiRouter.association.update,
        { params: { id }, body: { ...association, name }, headers },
        { context: getTestContext(headers) },
      )
    }
    const input: ApiInputs["logData"]["getFilterValues"] = {
      headers: { authorization: bob.authorization },
      query: { entityTable: "Association", entityId: cnamus.id },
    }
    const context = getTestContext(input.headers)

    // Act - When
    const output = await call(apiRouter.logData.getFilterValues, input, { context })

    // Assert - Then
    const expected = {
      tables: ["Association"],
      fields: [{ table: "Association", field: "name" }],
      modifiedBy: [
        { id: alice.userId, displayName: "Alice" },
        { id: bob.userId, displayName: "Bob" },
      ],
    }
    assert.deepEqual(output, expected)
  })

  it('should return "NOT_FOUND" to an association administrator for an association only assigned to another user', async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const adecaweb = await createAssociationTest("ADECAWEB")
    const alice = await createAuthTest({ associationIds: [cnamus.id] })
    const input: ApiInputs["logData"]["getFilterValues"] = {
      headers: { authorization: alice.authorization },
      query: { entityTable: "Association", entityId: adecaweb.id },
    }
    const context = getTestContext(input.headers)

    // Act - When
    const output = call(apiRouter.logData.getFilterValues, input, { context })

    // Assert - Then
    const expected = new ORPCError("NOT_FOUND", {
      message: `Association "${adecaweb.id}" does not exist.`,
    })
    await assert.rejects(output, expected)
  })

  it("should return only the values of the associations an association administrator manages when no entity is given", async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const adecaweb = await createAssociationTest("ADECAWEB")
    const alice = await createAuthTest({ displayName: "Alice", associationIds: [cnamus.id] })
    const bob = await createAuthTest({ displayName: "Bob", associationIds: [adecaweb.id] })
    for (const { user, association } of [
      { user: alice, association: cnamus },
      { user: bob, association: adecaweb },
    ]) {
      const headers = { authorization: user.authorization }
      await call(
        apiRouter.association.update,
        {
          params: { id: association.id },
          body: { name: `${association.name} 2`, siret: null, address: null, bankAccount: null },
          headers,
        },
        { context: getTestContext(headers) },
      )
    }
    const headers = { authorization: alice.authorization }

    // Act - When
    const output = await call(
      apiRouter.logData.getFilterValues,
      { headers, query: {} },
      { context: getTestContext(headers) },
    )

    // Assert - Then
    const expected = {
      tables: ["Association"],
      fields: [{ table: "Association", field: "name" }],
      modifiedBy: [{ id: alice.userId, displayName: "Alice" }],
    }
    assert.deepEqual(output, expected)
  })
})
