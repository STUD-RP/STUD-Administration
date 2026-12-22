import { call, ORPCError } from "@orpc/server"
import type { UserGetOutput } from "@repo/models/AuthUser"
import crypto from "node:crypto"
import assert from "node:assert/strict"
import { describe, it } from "bun:test"
import type { ApiInputs, CreateAuthTestOutput } from "../../../_test/utils.ts"
import {
  createAssociationTest,
  createAuthTest,
  createClassicUserTest,
  getHistoryTest,
  getTestContext,
} from "../../../_test/utils.ts"
import { apiRouter } from "../../router.ts"

const getUser = async (
  superAdministrator: CreateAuthTestOutput,
  userId: UserGetOutput["id"],
): Promise<Pick<UserGetOutput, "displayName" | "role"> & { associations: string[] }> => {
  const input: ApiInputs["user"]["get"] = {
    params: { id: userId },
    headers: { authorization: superAdministrator.authorization },
  }
  const user = await call(apiRouter.user.get, input, { context: getTestContext(input.headers) })
  return {
    displayName: user.displayName,
    role: user.role,
    associations: user.associations.map((association) => {
      return association.name
    }),
  }
}

describe("user.update", () => {
  it('should return "UNAUTHORIZED" when no authorization header is provided', async () => {
    // Arrange - Given
    const bob = await createClassicUserTest({ password: "password-test" })
    const input: ApiInputs["user"]["update"] = {
      params: { id: bob.userId },
      body: { displayName: "Bobby", role: "associationAdministrator", associationIds: [] },
      headers: {},
    }
    const context = getTestContext(input.headers)

    // Act - When
    const output = call(apiRouter.user.update, input, { context })

    // Assert - Then
    const expected = new ORPCError("UNAUTHORIZED")
    await assert.rejects(output, expected)
  })

  it('should return "FORBIDDEN" to an association administrator, and update nothing', async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const alice = await createAuthTest({ displayName: "Alice", role: "superAdministrator" })
    const bob = await createAuthTest({ displayName: "Bob", associationIds: [cnamus.id] })
    const carol = await createClassicUserTest({
      password: "password-test",
      displayName: "Carol",
      associationIds: [cnamus.id],
    })
    const input: ApiInputs["user"]["update"] = {
      params: { id: carol.userId },
      body: { displayName: "Caroline", role: "associationAdministrator", associationIds: [] },
      headers: { authorization: bob.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    const output = call(apiRouter.user.update, input, { context })

    // Assert - Then
    const expected = new ORPCError("FORBIDDEN", {
      message: 'Only a "superAdministrator" updates users.',
    })
    await assert.rejects(output, expected)
    const expectedUser = {
      displayName: "Carol",
      role: "associationAdministrator",
      associations: ["CNAMUS"],
    }
    assert.deepEqual(await getUser(alice, carol.userId), expectedUser)
  })

  it('should return "NOT_FOUND" when the user does not exist', async () => {
    // Arrange - Given
    const alice = await createAuthTest({ displayName: "Alice", role: "superAdministrator" })
    const userId = crypto.randomUUIDv7()
    const input: ApiInputs["user"]["update"] = {
      params: { id: userId },
      body: { displayName: "Bob", role: "associationAdministrator", associationIds: [] },
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    const output = call(apiRouter.user.update, input, { context })

    // Assert - Then
    const expected = new ORPCError("NOT_FOUND", { message: `User "${userId}" does not exist.` })
    await assert.rejects(output, expected)
  })

  it('should return "NOT_FOUND" when an association does not exist, and update nothing', async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const alice = await createAuthTest({ displayName: "Alice", role: "superAdministrator" })
    const bob = await createClassicUserTest({
      password: "password-test",
      displayName: "Bob",
      associationIds: [cnamus.id],
    })
    const input: ApiInputs["user"]["update"] = {
      params: { id: bob.userId },
      body: {
        displayName: "Bobby",
        role: "associationAdministrator",
        associationIds: [cnamus.id, crypto.randomUUIDv7()],
      },
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    const output = call(apiRouter.user.update, input, { context })

    // Assert - Then
    const expected = new ORPCError("NOT_FOUND", {
      message: "At least one association does not exist.",
    })
    await assert.rejects(output, expected)
    const expectedUser = {
      displayName: "Bob",
      role: "associationAdministrator",
      associations: ["CNAMUS"],
    }
    assert.deepEqual(await getUser(alice, bob.userId), expectedUser)
  })

  it('should return "BAD_REQUEST" for a super administrator with associations', async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const alice = await createAuthTest({ displayName: "Alice", role: "superAdministrator" })
    const bob = await createClassicUserTest({ password: "password-test", displayName: "Bob" })
    const input: ApiInputs["user"]["update"] = {
      params: { id: bob.userId },
      body: { displayName: "Bob", role: "superAdministrator", associationIds: [cnamus.id] },
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    const output = call(apiRouter.user.update, input, { context })

    // Assert - Then
    const expected = { code: "BAD_REQUEST" }
    await assert.rejects(output, expected)
  })

  it("should update the display name and replace the associations of the user", async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const adecaweb = await createAssociationTest("ADECAWEB")
    const bde = await createAssociationTest("BDE")
    const alice = await createAuthTest({ displayName: "Alice", role: "superAdministrator" })
    const bob = await createClassicUserTest({
      password: "password-test",
      displayName: "Bob",
      associationIds: [cnamus.id, adecaweb.id],
    })
    const input: ApiInputs["user"]["update"] = {
      params: { id: bob.userId },
      body: {
        displayName: "bobby",
        role: "associationAdministrator",
        associationIds: [adecaweb.id, bde.id, bde.id],
      },
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    await call(apiRouter.user.update, input, { context })

    // Assert - Then
    const output = await getUser(alice, bob.userId)
    const expected = {
      displayName: "Bobby",
      role: "associationAdministrator",
      associations: ["ADECAWEB", "BDE"],
    }
    assert.deepEqual(output, expected)
  })

  it("should promote a user to super administrator, removing their associations", async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const alice = await createAuthTest({ displayName: "Alice", role: "superAdministrator" })
    const bob = await createClassicUserTest({
      password: "password-test",
      displayName: "Bob",
      associationIds: [cnamus.id],
    })
    const input: ApiInputs["user"]["update"] = {
      params: { id: bob.userId },
      body: { displayName: "Bob", role: "superAdministrator", associationIds: [] },
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    await call(apiRouter.user.update, input, { context })

    // Assert - Then
    const output = await getUser(alice, bob.userId)
    const expected = { displayName: "Bob", role: "superAdministrator", associations: [] }
    assert.deepEqual(output, expected)
  })

  it("should let a super administrator update their own display name", async () => {
    // Arrange - Given
    const alice = await createAuthTest({ displayName: "Alice", role: "superAdministrator" })
    const input: ApiInputs["user"]["update"] = {
      params: { id: alice.userId },
      body: { displayName: "Alicia", role: "superAdministrator", associationIds: [] },
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    await call(apiRouter.user.update, input, { context })

    // Assert - Then
    const output = await getUser(alice, alice.userId)
    const expected = { displayName: "Alicia", role: "superAdministrator", associations: [] }
    assert.deepEqual(output, expected)
  })

  it('should return "FORBIDDEN" when the authenticated user updates their own role, and update nothing', async () => {
    // Arrange - Given
    const alice = await createAuthTest({ displayName: "Alice", role: "superAdministrator" })
    const input: ApiInputs["user"]["update"] = {
      params: { id: alice.userId },
      body: { displayName: "Alicia", role: "associationAdministrator", associationIds: [] },
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    const output = call(apiRouter.user.update, input, { context })

    // Assert - Then
    const expected = new ORPCError("FORBIDDEN", {
      message: `User "${alice.userId}" never updates their own role.`,
    })
    await assert.rejects(output, expected)
    const expectedUser = { displayName: "Alice", role: "superAdministrator", associations: [] }
    assert.deepEqual(await getUser(alice, alice.userId), expectedUser)
  })

  it("should never let two super administrators demote each other at the same instant", async () => {
    // Arrange - Given
    const alice = await createAuthTest({ displayName: "Alice", role: "superAdministrator" })
    const bob = await createAuthTest({ displayName: "Bob", role: "superAdministrator" })
    const carol = await createAuthTest({ displayName: "Carol", role: "superAdministrator" })
    const aliceInput: ApiInputs["user"]["update"] = {
      params: { id: bob.userId },
      body: { displayName: "Bob", role: "associationAdministrator", associationIds: [] },
      headers: { authorization: alice.authorization },
    }
    const bobInput: ApiInputs["user"]["update"] = {
      params: { id: alice.userId },
      body: { displayName: "Alice", role: "associationAdministrator", associationIds: [] },
      headers: { authorization: bob.authorization },
    }

    // Act - When
    const demotions = await Promise.allSettled([
      call(apiRouter.user.update, aliceInput, { context: getTestContext(aliceInput.headers) }),
      call(apiRouter.user.update, bobInput, { context: getTestContext(bobInput.headers) }),
    ])

    // Assert - Then
    const [aliceAfter, bobAfter] = await Promise.all([
      getUser(carol, alice.userId),
      getUser(carol, bob.userId),
    ])
    const output = {
      demotionsSucceeded: demotions.filter((demotion) => {
        return demotion.status === "fulfilled"
      }).length,
      superAdministratorsLeftAmongThem: [aliceAfter, bobAfter].filter((user) => {
        return user.role === "superAdministrator"
      }).length,
    }
    const expected = { demotionsSucceeded: 1, superAdministratorsLeftAmongThem: 1 }
    assert.deepEqual(output, expected)
  })

  it("should record only the fields that changed in the history of the user, with the names of their associations", async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const adecaweb = await createAssociationTest("ADECAWEB")
    const alice = await createAuthTest({ role: "superAdministrator" })
    const bob = await createAuthTest({ displayName: "Bob", associationIds: [cnamus.id] })
    const input: ApiInputs["user"]["update"] = {
      params: { id: bob.userId },
      body: {
        displayName: "Robert",
        role: "associationAdministrator",
        associationIds: [cnamus.id, adecaweb.id],
      },
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    await call(apiRouter.user.update, input, { context })

    // Assert - Then
    const output = await getHistoryTest({
      superAdministrator: alice,
      entityTable: "User",
      entityId: bob.userId,
    })
    const change = { action: "update", modifiedBy: alice.userId }
    const expected = [
      {
        ...change,
        field: "associations",
        oldValue: ["CNAMUS"],
        newValue: ["ADECAWEB", "CNAMUS"],
      },
      { ...change, field: "displayName", oldValue: "Bob", newValue: "Robert" },
    ]
    assert.deepEqual(output, expected)
  })

  it("should record nothing in the history when nothing changes", async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const adecaweb = await createAssociationTest("ADECAWEB")
    const alice = await createAuthTest({ role: "superAdministrator" })
    const bob = await createAuthTest({
      displayName: "Bob",
      associationIds: [cnamus.id, adecaweb.id],
    })
    const input: ApiInputs["user"]["update"] = {
      params: { id: bob.userId },
      body: {
        displayName: "Bob",
        role: "associationAdministrator",
        associationIds: [cnamus.id, adecaweb.id],
      },
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    await call(apiRouter.user.update, input, { context })

    // Assert - Then
    const output = await getHistoryTest({
      superAdministrator: alice,
      entityTable: "User",
      entityId: bob.userId,
    })
    const expected: typeof output = []
    assert.deepEqual(output, expected)
  })
})
