import crypto from "node:crypto"
import { call, ORPCError } from "@orpc/server"
import type { UserUpdate } from "@repo/models/AuthUser"
import assert from "node:assert/strict"
import { describe, it } from "bun:test"
import type { ApiInputs, CreateAuthTestOutput, CreateUserTestOutput } from "../../../_test/utils.ts"
import {
  createAssociationTest,
  createAuthTest,
  createUserTest,
  getHistoryTest,
  getKeycloakTest,
  getTestContext,
} from "../../../_test/utils.ts"
import { apiRouter } from "../../router.ts"

interface BuildInputInput extends Pick<UserUpdate, "associationIds"> {
  administrator: CreateAuthTestOutput
  user: Pick<CreateUserTestOutput, "userId">
}
const buildInput = (input: BuildInputInput): ApiInputs["user"]["update"] => {
  return {
    params: { id: input.user.userId },
    body: { associationIds: input.associationIds },
    headers: { authorization: input.administrator.authorization },
  }
}

interface AssociationsAssigned {
  application: string[]
  keycloak: string[]
}
const getAssociationsAssigned = async (
  superAdministrator: CreateAuthTestOutput,
  user: CreateUserTestOutput,
): Promise<AssociationsAssigned> => {
  const headers = { authorization: superAdministrator.authorization }
  const { associations } = await call(
    apiRouter.user.get,
    { params: { id: user.userId }, headers },
    { context: getTestContext(headers) },
  )
  return {
    application: associations.map((association) => {
      return association.name
    }),
    keycloak: [...getKeycloakTest().getAccount(user.userId).boardAssociationSlugs].toSorted(),
  }
}

describe("user.update", () => {
  it('should return "UNAUTHORIZED" when no authorization header is provided', async () => {
    // Arrange - Given
    const bob = await createUserTest()
    const input: ApiInputs["user"]["update"] = {
      params: { id: bob.userId },
      body: { associationIds: [] },
      headers: {},
    }

    // Act - When
    const output = call(apiRouter.user.update, input, { context: getTestContext(input.headers) })

    // Assert - Then
    const expected = new ORPCError("UNAUTHORIZED")
    await assert.rejects(output, expected)
  })

  it('should return "FORBIDDEN" to an association administrator, and update nothing', async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const alice = await createAuthTest({ role: "superAdministrator" })
    const bob = await createAuthTest({ associationIds: [cnamus.id] })
    const carol = await createUserTest({ associationIds: [cnamus.id] })
    const input = buildInput({ administrator: bob, user: carol, associationIds: [] })

    // Act - When
    const output = call(apiRouter.user.update, input, { context: getTestContext(input.headers) })

    // Assert - Then
    const expected = new ORPCError("FORBIDDEN", {
      message: 'Only a "superAdministrator" updates users.',
    })
    await assert.rejects(output, expected)
    const expectedAssociations = { application: ["CNAMUS"], keycloak: ["cnamus"] }
    assert.deepEqual(await getAssociationsAssigned(alice, carol), expectedAssociations)
  })

  it('should return "FORBIDDEN" for a super administrator, whose rights come from Keycloak', async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const alice = await createAuthTest({ role: "superAdministrator" })
    const input = buildInput({ administrator: alice, user: alice, associationIds: [cnamus.id] })

    // Act - When
    const output = call(apiRouter.user.update, input, { context: getTestContext(input.headers) })

    // Assert - Then
    const expected = new ORPCError("FORBIDDEN", {
      message: `User "${alice.userId}" is a "superAdministrator", who has no association.`,
    })
    await assert.rejects(output, expected)
  })

  it('should return "NOT_FOUND" when the user does not exist', async () => {
    // Arrange - Given
    const alice = await createAuthTest({ role: "superAdministrator" })
    const userId = crypto.randomUUIDv7()
    const input = buildInput({ administrator: alice, user: { userId }, associationIds: [] })

    // Act - When
    const output = call(apiRouter.user.update, input, { context: getTestContext(input.headers) })

    // Assert - Then
    const expected = new ORPCError("NOT_FOUND", { message: `User "${userId}" does not exist.` })
    await assert.rejects(output, expected)
  })

  it('should return "NOT_FOUND" when an association does not exist, and update nothing', async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const alice = await createAuthTest({ role: "superAdministrator" })
    const bob = await createUserTest({ associationIds: [cnamus.id] })
    const input = buildInput({
      administrator: alice,
      user: bob,
      associationIds: [crypto.randomUUIDv7()],
    })

    // Act - When
    const output = call(apiRouter.user.update, input, { context: getTestContext(input.headers) })

    // Assert - Then
    const expected = new ORPCError("NOT_FOUND", {
      message: "At least one association does not exist.",
    })
    await assert.rejects(output, expected)
    const expectedAssociations = { application: ["CNAMUS"], keycloak: ["cnamus"] }
    assert.deepEqual(await getAssociationsAssigned(alice, bob), expectedAssociations)
  })

  it("should replace the associations of the user, here and in Keycloak", async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const adecaweb = await createAssociationTest("ADECAWEB")
    const bde = await createAssociationTest("BDE")
    const alice = await createAuthTest({ role: "superAdministrator" })
    const bob = await createUserTest({ associationIds: [cnamus.id, adecaweb.id] })
    const input = buildInput({
      administrator: alice,
      user: bob,
      associationIds: [adecaweb.id, bde.id, bde.id],
    })

    // Act - When
    await call(apiRouter.user.update, input, { context: getTestContext(input.headers) })

    // Assert - Then
    const output = await getAssociationsAssigned(alice, bob)
    const expected = { application: ["ADECAWEB", "BDE"], keycloak: ["adecaweb", "bde"] }
    assert.deepEqual(output, expected)
  })

  it("should take the last association away", async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const alice = await createAuthTest({ role: "superAdministrator" })
    const bob = await createUserTest({ associationIds: [cnamus.id] })
    const input = buildInput({ administrator: alice, user: bob, associationIds: [] })

    // Act - When
    await call(apiRouter.user.update, input, { context: getTestContext(input.headers) })

    // Assert - Then
    const output = await getAssociationsAssigned(alice, bob)
    const expected = { application: [], keycloak: [] }
    assert.deepEqual(output, expected)
  })

  it("should save only what Keycloak accepted when one association fails", async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const adecaweb = await createAssociationTest("ADECAWEB")
    const bde = await createAssociationTest("BDE")
    const alice = await createAuthTest({ role: "superAdministrator" })
    const bob = await createUserTest({ associationIds: [cnamus.id] })
    getKeycloakTest().brokenAssociationSlugs.add("bde")
    const input = buildInput({
      administrator: alice,
      user: bob,
      associationIds: [adecaweb.id, bde.id],
    })

    // Act - When
    const output = call(apiRouter.user.update, input, { context: getTestContext(input.headers) })

    // Assert - Then
    await assert.rejects(output, AggregateError)
    const expected = { application: ["ADECAWEB"], keycloak: ["adecaweb"] }
    assert.deepEqual(await getAssociationsAssigned(alice, bob), expected)
  })

  it("should record the associations in the history of the user, by name", async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const adecaweb = await createAssociationTest("ADECAWEB")
    const alice = await createAuthTest({ role: "superAdministrator" })
    const bob = await createUserTest({ associationIds: [cnamus.id] })
    const input = buildInput({
      administrator: alice,
      user: bob,
      associationIds: [cnamus.id, adecaweb.id],
    })

    // Act - When
    await call(apiRouter.user.update, input, { context: getTestContext(input.headers) })

    // Assert - Then
    const output = await getHistoryTest({
      superAdministrator: alice,
      entityTable: "User",
      entityId: bob.userId,
    })
    const expected = [
      {
        action: "update",
        field: "associations",
        oldValue: ["CNAMUS"],
        newValue: ["ADECAWEB", "CNAMUS"],
        modifiedBy: alice.userId,
      },
    ]
    assert.deepEqual(output, expected)
  })

  it("should record nothing in the history when nothing changes", async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const alice = await createAuthTest({ role: "superAdministrator" })
    const bob = await createUserTest({ associationIds: [cnamus.id] })
    const input = buildInput({ administrator: alice, user: bob, associationIds: [cnamus.id] })

    // Act - When
    await call(apiRouter.user.update, input, { context: getTestContext(input.headers) })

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
