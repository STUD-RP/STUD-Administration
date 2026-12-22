import crypto from "node:crypto"
import { call } from "@orpc/server"
import type { AdminAccountV1 } from "@repo/models/AuthUserV1"
import assert from "node:assert/strict"
import { describe, it } from "bun:test"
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
import type { Caller } from "../getCaller.ts"
import type { RequestV1TestOutput } from "../_test/utils.ts"
import {
  CALLER_STUDRP_ADMIN,
  getAssociationCaller,
  getServiceCaller,
  requestV1Test,
} from "../_test/utils.ts"

const HUGO = {
  email: "tresorier@cnamus.example",
  firstName: "Hugo",
  lastName: "Bernard",
  roles: ["BUREAU"],
} as const

const inviteTest = async (caller: Caller, body: unknown = HUGO): Promise<RequestV1TestOutput> => {
  return await requestV1Test({
    method: "POST",
    path: "/v1/associations/cnamus/admin-accounts",
    caller,
    body,
  })
}

const listCnamusAdminAccountsTest = async (): Promise<unknown> => {
  const { body } = await requestV1Test({
    method: "GET",
    path: "/v1/associations/cnamus/admin-accounts",
    caller: CALLER_STUDRP_ADMIN,
  })
  return body
}

describe("createAdminAccount", () => {
  for (const [description, caller] of [
    ["a board member of the association", getAssociationCaller("cnamus", "BUREAU")],
    ["a service", getServiceCaller("stud")],
  ] as const) {
    it(`should answer 403 to ${description}, and invite nobody`, async () => {
      // Arrange - Given
      await createAssociationTest("CNAMUS")

      // Act - When
      const { status: output } = await inviteTest(caller)

      // Assert - Then
      const expected = 403
      assert.strictEqual(output, expected)
      assert.strictEqual(getKeycloakTest().accounts.size, 0)
    })
  }

  it("should invite a person who then signs in and manages only the association", async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    await createAssociationTest("ADECAWEB")

    // Act - When
    const output = await inviteTest(CALLER_STUDRP_ADMIN)

    // Assert - Then
    const { accountId } = output.body as Pick<AdminAccountV1, "accountId">
    const expected = {
      status: 201,
      body: {
        accountId,
        email: HUGO.email,
        name: "Hugo Bernard",
        roles: ["BUREAU"],
        active: true,
      },
    }
    assert.deepEqual(output, expected)
    assert.deepEqual(await listCnamusAdminAccountsTest(), [expected.body])
    assert.deepEqual(getKeycloakTest().invitedAccountIds, [accountId])
    const { authorization } = await signInTest({ userId: accountId })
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

  it("should reuse the account and the name of a person who already has one, without inviting them", async () => {
    // Arrange - Given
    await createAssociationTest("CNAMUS")
    const accountId = crypto.randomUUIDv7()
    getKeycloakTest().accounts.set(accountId, {
      id: accountId,
      displayName: "Hugo BERNARD-MARTIN",
      email: HUGO.email,
      isEmailVerified: true,
      isEnabled: true,
      isStaff: false,
      boardAssociationSlugs: new Set(),
    })

    // Act - When
    const { body } = await inviteTest(CALLER_STUDRP_ADMIN)

    // Assert - Then
    const { accountId: accountIdReused, name } = body as Pick<AdminAccountV1, "accountId" | "name">
    const output = { accountId: accountIdReused, name }
    const expected = { accountId, name: "Hugo BERNARD-MARTIN" }
    assert.deepEqual(output, expected)
    assert.deepEqual(getKeycloakTest().invitedAccountIds, [])
  })

  it("should keep the other associations of the person", async () => {
    // Arrange - Given
    await createAssociationTest("CNAMUS")
    const adecaweb = await createAssociationTest("ADECAWEB")
    const alice = await createAuthTest({ role: "superAdministrator" })
    const bob = await createUserTest({ associationIds: [adecaweb.id] })
    const headers = { authorization: alice.authorization }

    // Act - When
    await inviteTest(CALLER_STUDRP_ADMIN, { ...HUGO, email: bob.email })

    // Assert - Then
    const user = await call(
      apiRouter.user.get,
      { params: { id: bob.userId }, headers },
      { context: getTestContext(headers) },
    )
    const output = user.associations.map((association) => {
      return association.name
    })
    const expected = ["ADECAWEB", "CNAMUS"]
    assert.deepEqual(output, expected)
  })

  it("should answer 409 to an invitation sent again, even before the person accepts the first one", async () => {
    // Arrange - Given
    await createAssociationTest("CNAMUS")
    await inviteTest(CALLER_STUDRP_ADMIN)

    // Act - When
    const { status: output } = await inviteTest(CALLER_STUDRP_ADMIN)

    // Assert - Then
    const expected = 409
    assert.strictEqual(output, expected)
    assert.strictEqual(getKeycloakTest().invitedAccountIds.length, 1)
  })

  it("should answer 409 for a member of the team, and give them nothing", async () => {
    // Arrange - Given
    await createAssociationTest("CNAMUS")
    const alice = await createUserTest({ role: "superAdministrator" })

    // Act - When
    const { status: output } = await inviteTest(CALLER_STUDRP_ADMIN, {
      ...HUGO,
      email: alice.email,
    })

    // Assert - Then
    const expected = 409
    assert.strictEqual(output, expected)
    assert.deepEqual(await listCnamusAdminAccountsTest(), [])
  })

  it("should finish an invitation that Keycloak interrupted", async () => {
    // Arrange - Given
    await createAssociationTest("CNAMUS")
    getKeycloakTest().brokenAssociationSlugs.add("cnamus")
    const { status: statusInterrupted } = await inviteTest(CALLER_STUDRP_ADMIN)
    getKeycloakTest().brokenAssociationSlugs.clear()

    // Act - When
    const { status } = await inviteTest(CALLER_STUDRP_ADMIN)

    // Assert - Then
    const output = [statusInterrupted, status]
    const expected = [500, 201]
    assert.deepEqual(output, expected)
    assert.strictEqual(getKeycloakTest().invitedAccountIds.length, 1)
  })

  it("should answer 404 for an association that does not exist, and invite nobody", async () => {
    // Arrange - Given
    const caller = CALLER_STUDRP_ADMIN

    // Act - When
    const { status: output } = await inviteTest(caller)

    // Assert - Then
    const expected = 404
    assert.strictEqual(output, expected)
    assert.strictEqual(getKeycloakTest().accounts.size, 0)
  })

  it("should record in the history the user of the administration app who called", async () => {
    // Arrange - Given
    await createAssociationTest("CNAMUS")
    const alice = await createAuthTest({ role: "superAdministrator" })

    // Act - When
    const { body } = await inviteTest({ ...CALLER_STUDRP_ADMIN, id: alice.userId })

    // Assert - Then
    const { accountId } = body as Pick<AdminAccountV1, "accountId">
    const output = await getHistoryTest({
      superAdministrator: alice,
      entityTable: "User",
      entityId: accountId,
    })
    const expected = [
      { action: "create", field: null, oldValue: null, newValue: null, modifiedBy: alice.userId },
    ]
    assert.deepEqual(output, expected)
  })

  for (const [field, change] of [
    ["roles[0]", { roles: ["STUDRP_ADMIN"] }],
    ["roles", { roles: [] }],
    ["roles", { roles: ["BUREAU", "BUREAU"] }],
    ["email", { email: "tresorier" }],
    ["firstName", { firstName: "" }],
    ["lastName", { lastName: "Bernard\0" }],
  ] as const) {
    it(`should answer 422 and name "${field}" for ${JSON.stringify(change)}`, async () => {
      // Arrange - Given
      await createAssociationTest("CNAMUS")

      // Act - When
      const { body } = await inviteTest(CALLER_STUDRP_ADMIN, { ...HUGO, ...change })

      // Assert - Then
      const { status, errors } = body as { status: number; errors: Array<{ field: string }> }
      const output = { status, field: errors[0]?.field }
      const expected = { status: 422, field }
      assert.deepEqual(output, expected)
    })
  }
})
