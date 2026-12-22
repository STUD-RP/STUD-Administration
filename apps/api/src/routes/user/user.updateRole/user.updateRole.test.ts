import { call, ORPCError } from "@orpc/server"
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

const getUsersRoleAndAssociations = async (
  superAdministrator: CreateAuthTestOutput,
): Promise<Array<[string, string, string[]]>> => {
  const input: ApiInputs["user"]["search"] = {
    headers: { authorization: superAdministrator.authorization },
    query: {},
  }
  const { items } = await call(apiRouter.user.search, input, {
    context: getTestContext(input.headers),
  })
  return items.map((item) => {
    return [
      item.displayName,
      item.role,
      item.associations.map((association) => {
        return association.name
      }),
    ]
  })
}

describe("user.updateRole", () => {
  it('should return "UNAUTHORIZED" when no authorization header is provided', async () => {
    // Arrange - Given
    const bob = await createClassicUserTest({ password: "password-test" })
    const input: ApiInputs["user"]["updateRole"] = {
      body: { userIds: [bob.userId], role: "superAdministrator" },
      headers: {},
    }
    const context = getTestContext(input.headers)

    // Act - When
    const output = call(apiRouter.user.updateRole, input, { context })

    // Assert - Then
    const expected = new ORPCError("UNAUTHORIZED")
    await assert.rejects(output, expected)
  })

  it('should return "FORBIDDEN" to an association administrator, and update nobody', async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const alice = await createAuthTest({ displayName: "Alice", role: "superAdministrator" })
    const bob = await createAuthTest({ displayName: "Bob", associationIds: [cnamus.id] })
    const carol = await createClassicUserTest({
      password: "password-test",
      displayName: "Carol",
      associationIds: [cnamus.id],
    })
    const input: ApiInputs["user"]["updateRole"] = {
      body: { userIds: [carol.userId], role: "superAdministrator" },
      headers: { authorization: bob.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    const output = call(apiRouter.user.updateRole, input, { context })

    // Assert - Then
    const expected = new ORPCError("FORBIDDEN", {
      message: 'Only a "superAdministrator" updates the role of users.',
    })
    await assert.rejects(output, expected)
    const expectedUsers = [
      ["Alice", "superAdministrator", []],
      ["Bob", "associationAdministrator", ["CNAMUS"]],
      ["Carol", "associationAdministrator", ["CNAMUS"]],
    ]
    assert.deepEqual(await getUsersRoleAndAssociations(alice), expectedUsers)
  })

  it('should return "FORBIDDEN" when the authenticated user is among the users, and update nobody', async () => {
    // Arrange - Given
    const alice = await createAuthTest({ displayName: "Alice", role: "superAdministrator" })
    const bob = await createClassicUserTest({
      password: "password-test",
      displayName: "Bob",
      role: "superAdministrator",
    })
    const input: ApiInputs["user"]["updateRole"] = {
      body: { userIds: [bob.userId, alice.userId], role: "associationAdministrator" },
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    const output = call(apiRouter.user.updateRole, input, { context })

    // Assert - Then
    const expected = new ORPCError("FORBIDDEN", {
      message: `User "${alice.userId}" never updates their own role.`,
    })
    await assert.rejects(output, expected)
    const expectedUsers = [
      ["Alice", "superAdministrator", []],
      ["Bob", "superAdministrator", []],
    ]
    assert.deepEqual(await getUsersRoleAndAssociations(alice), expectedUsers)
  })

  it('should return "NOT_FOUND" when a user does not exist, and update nobody', async () => {
    // Arrange - Given
    const alice = await createAuthTest({ displayName: "Alice", role: "superAdministrator" })
    const bob = await createClassicUserTest({ password: "password-test", displayName: "Bob" })
    const input: ApiInputs["user"]["updateRole"] = {
      body: { userIds: [bob.userId, crypto.randomUUIDv7()], role: "superAdministrator" },
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    const output = call(apiRouter.user.updateRole, input, { context })

    // Assert - Then
    const expected = new ORPCError("NOT_FOUND", { message: "At least one user does not exist." })
    await assert.rejects(output, expected)
    const expectedUsers = [
      ["Alice", "superAdministrator", []],
      ["Bob", "associationAdministrator", []],
    ]
    assert.deepEqual(await getUsersRoleAndAssociations(alice), expectedUsers)
  })

  it("should promote users to super administrator, removing their associations", async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const adecaweb = await createAssociationTest("ADECAWEB")
    const alice = await createAuthTest({ displayName: "Alice", role: "superAdministrator" })
    const bob = await createClassicUserTest({
      password: "password-test",
      displayName: "Bob",
      associationIds: [cnamus.id, adecaweb.id],
    })
    const carol = await createClassicUserTest({
      password: "password-test",
      displayName: "Carol",
      associationIds: [cnamus.id],
    })
    await createClassicUserTest({
      password: "password-test",
      displayName: "Dave",
      associationIds: [cnamus.id],
    })
    const input: ApiInputs["user"]["updateRole"] = {
      body: { userIds: [bob.userId, carol.userId], role: "superAdministrator" },
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    await call(apiRouter.user.updateRole, input, { context })

    // Assert - Then
    const output = await getUsersRoleAndAssociations(alice)
    const expected = [
      ["Alice", "superAdministrator", []],
      ["Bob", "superAdministrator", []],
      ["Carol", "superAdministrator", []],
      ["Dave", "associationAdministrator", ["CNAMUS"]],
    ]
    assert.deepEqual(output, expected)
  })

  it("should demote a super administrator to an association administrator without any association", async () => {
    // Arrange - Given
    const alice = await createAuthTest({ displayName: "Alice", role: "superAdministrator" })
    const bob = await createClassicUserTest({
      password: "password-test",
      displayName: "Bob",
      role: "superAdministrator",
    })
    const input: ApiInputs["user"]["updateRole"] = {
      body: { userIds: [bob.userId], role: "associationAdministrator" },
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    await call(apiRouter.user.updateRole, input, { context })

    // Assert - Then
    const output = await getUsersRoleAndAssociations(alice)
    const expected = [
      ["Alice", "superAdministrator", []],
      ["Bob", "associationAdministrator", []],
    ]
    assert.deepEqual(output, expected)
  })

  it("should leave untouched the users who already hold the role, their associations included", async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const alice = await createAuthTest({ displayName: "Alice", role: "superAdministrator" })
    const bob = await createClassicUserTest({
      password: "password-test",
      displayName: "Bob",
      associationIds: [cnamus.id],
    })
    const carol = await createClassicUserTest({
      password: "password-test",
      displayName: "Carol",
      role: "superAdministrator",
    })
    const input: ApiInputs["user"]["updateRole"] = {
      body: { userIds: [bob.userId, carol.userId], role: "associationAdministrator" },
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    await call(apiRouter.user.updateRole, input, { context })

    // Assert - Then
    const output = await getUsersRoleAndAssociations(alice)
    const expected = [
      ["Alice", "superAdministrator", []],
      ["Bob", "associationAdministrator", ["CNAMUS"]],
      ["Carol", "associationAdministrator", []],
    ]
    assert.deepEqual(output, expected)
  })

  it("should apply the new role on the next request of the updated user", async () => {
    // Arrange - Given
    const alice = await createAuthTest({ displayName: "Alice", role: "superAdministrator" })
    const bob = await createAuthTest({ displayName: "Bob", role: "superAdministrator" })
    const carol = await createClassicUserTest({ password: "password-test", displayName: "Carol" })
    await call(
      apiRouter.user.updateRole,
      {
        body: { userIds: [bob.userId], role: "associationAdministrator" },
        headers: { authorization: alice.authorization },
      },
      { context: getTestContext({ authorization: alice.authorization }) },
    )
    const input: ApiInputs["user"]["updateRole"] = {
      body: { userIds: [carol.userId], role: "superAdministrator" },
      headers: { authorization: bob.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    const output = call(apiRouter.user.updateRole, input, { context })

    // Assert - Then
    const expected = new ORPCError("FORBIDDEN", {
      message: 'Only a "superAdministrator" updates the role of users.',
    })
    await assert.rejects(output, expected)
  })

  it("should never let two super administrators demote each other at the same instant", async () => {
    // Arrange - Given
    const alice = await createAuthTest({ displayName: "Alice", role: "superAdministrator" })
    const bob = await createAuthTest({ displayName: "Bob", role: "superAdministrator" })
    const carol = await createAuthTest({ displayName: "Carol", role: "superAdministrator" })
    const aliceInput: ApiInputs["user"]["updateRole"] = {
      body: { userIds: [bob.userId], role: "associationAdministrator" },
      headers: { authorization: alice.authorization },
    }
    const bobInput: ApiInputs["user"]["updateRole"] = {
      body: { userIds: [alice.userId], role: "associationAdministrator" },
      headers: { authorization: bob.authorization },
    }

    // Act - When
    const demotions = await Promise.allSettled([
      call(apiRouter.user.updateRole, aliceInput, {
        context: getTestContext(aliceInput.headers),
      }),
      call(apiRouter.user.updateRole, bobInput, { context: getTestContext(bobInput.headers) }),
    ])

    // Assert - Then
    const users = await getUsersRoleAndAssociations(carol)
    const output = {
      demotionsSucceeded: demotions.filter((demotion) => {
        return demotion.status === "fulfilled"
      }).length,
      superAdministratorsLeftAmongThem: users.filter(([displayName, role]) => {
        return displayName !== "Carol" && role === "superAdministrator"
      }).length,
    }
    const expected = { demotionsSucceeded: 1, superAdministratorsLeftAmongThem: 1 }
    assert.deepEqual(output, expected)
  })

  it("should record the new role and the removed associations in the history of each updated user", async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const adecaweb = await createAssociationTest("ADECAWEB")
    const alice = await createAuthTest({ role: "superAdministrator" })
    const bob = await createAuthTest({ associationIds: [cnamus.id, adecaweb.id] })
    const carol = await createAuthTest({ role: "superAdministrator" })
    const input: ApiInputs["user"]["updateRole"] = {
      body: { userIds: [bob.userId, carol.userId], role: "superAdministrator" },
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    await call(apiRouter.user.updateRole, input, { context })

    // Assert - Then
    const [bobHistory, carolHistory] = await Promise.all(
      [bob, carol].map(async (user) => {
        return await getHistoryTest({
          superAdministrator: alice,
          entityTable: "User",
          entityId: user.userId,
        })
      }),
    )
    const change = { action: "update", modifiedBy: alice.userId }
    const expectedBobHistory = [
      { ...change, field: "associations", oldValue: ["ADECAWEB", "CNAMUS"], newValue: [] },
      {
        ...change,
        field: "role",
        oldValue: "associationAdministrator",
        newValue: "superAdministrator",
      },
    ]
    assert.deepEqual(bobHistory, expectedBobHistory)
    const expectedCarolHistory: typeof carolHistory = []
    assert.deepEqual(carolHistory, expectedCarolHistory)
  })
})
