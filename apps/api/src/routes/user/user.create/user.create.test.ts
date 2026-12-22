import crypto from "node:crypto"
import { call, ORPCError } from "@orpc/server"
import type { UserCreate, UserSearchItem } from "@repo/models/AuthUser"
import assert from "node:assert/strict"
import { describe, it } from "bun:test"
import type { ApiInputs, CreateAuthTestOutput } from "../../../_test/utils.ts"
import {
  createAssociationTest,
  createAuthTest,
  createUserTest,
  getHistoryTest,
  getKeycloakTest,
  getTestContext,
  signInTest,
} from "../../../_test/utils.ts"
import { apiRouter } from "../../router.ts"

const BOB = {
  firstName: "Bob",
  lastName: "MARTIN",
  email: "bob@example.com",
} as const satisfies Omit<UserCreate, "associationIds">

interface BuildInputInput extends Pick<UserCreate, "associationIds"> {
  administrator: CreateAuthTestOutput
  email?: UserCreate["email"]
}
const buildInput = (input: BuildInputInput): ApiInputs["user"]["create"] => {
  const { administrator, associationIds, email } = input
  return {
    body: { ...BOB, email: email ?? BOB.email, associationIds },
    headers: { authorization: administrator.authorization },
  }
}

interface UserListed extends Pick<UserSearchItem, "displayName" | "role"> {
  associations: string[]
}
const getUserByEmail = async (
  superAdministrator: CreateAuthTestOutput,
  email: UserSearchItem["email"],
): Promise<UserListed | null> => {
  const headers = { authorization: superAdministrator.authorization }
  const { items } = await call(
    apiRouter.user.search,
    { headers, query: {} },
    { context: getTestContext(headers) },
  )
  const user = items.find((item) => {
    return item.email === email
  })
  if (user == null) {
    return null
  }
  return {
    displayName: user.displayName,
    role: user.role,
    associations: user.associations.map((association) => {
      return association.name
    }),
  }
}

describe("user.create", () => {
  it('should return "UNAUTHORIZED" when no authorization header is provided', async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const input: ApiInputs["user"]["create"] = {
      body: { ...BOB, associationIds: [cnamus.id] },
      headers: {},
    }

    // Act - When
    const output = call(apiRouter.user.create, input, { context: getTestContext(input.headers) })

    // Assert - Then
    const expected = new ORPCError("UNAUTHORIZED")
    await assert.rejects(output, expected)
  })

  it('should return "FORBIDDEN" to an association administrator, creating and inviting nobody', async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const carol = await createAuthTest({ associationIds: [cnamus.id] })
    const accountsCount = getKeycloakTest().accounts.size
    const input = buildInput({ administrator: carol, associationIds: [cnamus.id] })

    // Act - When
    const output = call(apiRouter.user.create, input, { context: getTestContext(input.headers) })

    // Assert - Then
    const expected = new ORPCError("FORBIDDEN", {
      message: 'Only a "superAdministrator" creates users.',
    })
    await assert.rejects(output, expected)
    assert.strictEqual(getKeycloakTest().accounts.size, accountsCount)
    assert.deepEqual(getKeycloakTest().invitedAccountIds, [])
  })

  it("should invite a person who then signs in and manages only their associations", async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    await createAssociationTest("ADECAWEB")
    const alice = await createAuthTest({ role: "superAdministrator" })
    const input = buildInput({ administrator: alice, associationIds: [cnamus.id] })

    // Act - When
    const { id } = await call(apiRouter.user.create, input, {
      context: getTestContext(input.headers),
    })

    // Assert - Then
    const output = await getUserByEmail(alice, BOB.email)
    const expected = {
      displayName: "Bob MARTIN",
      role: "associationAdministrator",
      associations: ["CNAMUS"],
    }
    assert.deepEqual(output, expected)
    assert.deepEqual(getKeycloakTest().invitedAccountIds, [id])
    const { authorization } = await signInTest({ userId: id })
    const headers = { authorization }
    const { items } = await call(
      apiRouter.association.search,
      { headers, query: {} },
      { context: getTestContext(headers) },
    )
    const expectedAssociationIds = [cnamus.id]
    assert.deepEqual(
      items.map((association) => {
        return association.id
      }),
      expectedAssociationIds,
    )
  })

  it("should create the groups of an association that has none yet", async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const alice = await createAuthTest({ role: "superAdministrator" })
    const input = buildInput({ administrator: alice, associationIds: [cnamus.id] })

    // Act - When
    await call(apiRouter.user.create, input, { context: getTestContext(input.headers) })

    // Assert - Then
    const output = [...getKeycloakTest().associationSlugs]
    const expected = ["cnamus"]
    assert.deepEqual(output, expected)
  })

  it("should reuse the account and the name of a person who already has one, without inviting them", async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const alice = await createAuthTest({ role: "superAdministrator" })
    const accountId = crypto.randomUUIDv7()
    getKeycloakTest().accounts.set(accountId, {
      id: accountId,
      displayName: "Robert MARTIN",
      email: BOB.email,
      isEmailVerified: true,
      isEnabled: true,
      isStaff: false,
      boardAssociationSlugs: new Set(),
    })
    const input = buildInput({ administrator: alice, associationIds: [cnamus.id] })

    // Act - When
    const output = await call(apiRouter.user.create, input, {
      context: getTestContext(input.headers),
    })

    // Assert - Then
    const expected = { id: accountId }
    assert.deepEqual(output, expected)
    assert.strictEqual((await getUserByEmail(alice, BOB.email))?.displayName, "Robert MARTIN")
    assert.deepEqual(getKeycloakTest().invitedAccountIds, [])
  })

  it("should add associations to a user, keeping their name and the associations they have", async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const adecaweb = await createAssociationTest("ADECAWEB")
    const alice = await createAuthTest({ role: "superAdministrator" })
    const carol = await createUserTest({ displayName: "Carol", associationIds: [cnamus.id] })
    const input = buildInput({
      administrator: alice,
      associationIds: [cnamus.id, adecaweb.id],
      email: carol.email,
    })

    // Act - When
    await call(apiRouter.user.create, input, { context: getTestContext(input.headers) })

    // Assert - Then
    const output = await getUserByEmail(alice, carol.email)
    const expected = {
      displayName: "Carol",
      role: "associationAdministrator",
      associations: ["ADECAWEB", "CNAMUS"],
    }
    assert.deepEqual(output, expected)
  })

  it('should return "CONFLICT" when the user already administers the associations', async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const alice = await createAuthTest({ role: "superAdministrator" })
    const carol = await createUserTest({ associationIds: [cnamus.id] })
    const input = buildInput({
      administrator: alice,
      associationIds: [cnamus.id],
      email: carol.email,
    })

    // Act - When
    const output = call(apiRouter.user.create, input, { context: getTestContext(input.headers) })

    // Assert - Then
    const expected = new ORPCError("CONFLICT", {
      message: `User "${carol.userId}" already administers these associations.`,
      data: { reason: "alreadyAssigned" },
    })
    await assert.rejects(output, expected)
  })

  it('should return "CONFLICT" for a member of the team', async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const alice = await createAuthTest({ role: "superAdministrator" })
    const input = buildInput({
      administrator: alice,
      associationIds: [cnamus.id],
      email: alice.email,
    })

    // Act - When
    const output = call(apiRouter.user.create, input, { context: getTestContext(input.headers) })

    // Assert - Then
    const expected = new ORPCError("CONFLICT", {
      message: `Account "${alice.userId}" belongs to the team.`,
      data: { reason: "staff" },
    })
    await assert.rejects(output, expected)
  })

  it("should send the invitation again to a person who never accepted it", async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const alice = await createAuthTest({ role: "superAdministrator" })
    const input = buildInput({ administrator: alice, associationIds: [cnamus.id] })
    const context = getTestContext(input.headers)
    const { id } = await call(apiRouter.user.create, input, { context })

    // Act - When
    await call(apiRouter.user.create, input, { context })

    // Assert - Then
    const output = getKeycloakTest().invitedAccountIds
    const expected = [id, id]
    assert.deepEqual(output, expected)
  })

  it("should show nobody when Keycloak fails, then finish when invited again", async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const alice = await createAuthTest({ role: "superAdministrator" })
    const input = buildInput({ administrator: alice, associationIds: [cnamus.id] })
    const context = getTestContext(input.headers)
    getKeycloakTest().brokenAssociationSlugs.add("cnamus")
    await assert.rejects(call(apiRouter.user.create, input, { context }))
    const userAfterFailure = await getUserByEmail(alice, BOB.email)
    getKeycloakTest().brokenAssociationSlugs.clear()

    // Act - When
    await call(apiRouter.user.create, input, { context })

    // Assert - Then
    const output = [userAfterFailure, (await getUserByEmail(alice, BOB.email))?.associations]
    const expected = [null, ["CNAMUS"]]
    assert.deepEqual(output, expected)
  })

  it('should return "NOT_FOUND" when an association does not exist, creating nobody', async () => {
    // Arrange - Given
    const alice = await createAuthTest({ role: "superAdministrator" })
    const accountsCount = getKeycloakTest().accounts.size
    const input = buildInput({
      administrator: alice,
      associationIds: [crypto.randomUUIDv7()],
    })

    // Act - When
    const output = call(apiRouter.user.create, input, { context: getTestContext(input.headers) })

    // Assert - Then
    const expected = new ORPCError("NOT_FOUND", {
      message: "At least one association does not exist.",
    })
    await assert.rejects(output, expected)
    assert.strictEqual(getKeycloakTest().accounts.size, accountsCount)
  })

  it("should record who invited the user in the history", async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const alice = await createAuthTest({ role: "superAdministrator" })
    const input = buildInput({ administrator: alice, associationIds: [cnamus.id] })

    // Act - When
    const { id } = await call(apiRouter.user.create, input, {
      context: getTestContext(input.headers),
    })

    // Assert - Then
    const output = await getHistoryTest({
      superAdministrator: alice,
      entityTable: "User",
      entityId: id,
    })
    const expected = [
      { action: "create", field: null, oldValue: null, newValue: null, modifiedBy: alice.userId },
    ]
    assert.deepEqual(output, expected)
  })
})
