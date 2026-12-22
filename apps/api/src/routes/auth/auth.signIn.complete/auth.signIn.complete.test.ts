import crypto from "node:crypto"
import { call, ORPCError } from "@orpc/server"
import type { AuthAuthorization, AuthSignInStartOutput, AuthState } from "@repo/models/AuthUser"
import { I18N_LOCALE_DEFAULT, TIMEZONE_DEFAULT, TimezoneListedZod } from "@repo/models/I18n"
import assert from "node:assert/strict"
import { describe, it } from "bun:test"
import type { ApiInputs } from "../../../_test/utils.ts"
import {
  createAssociationTest,
  createAuthTest,
  createUserTest,
  getHistoryTest,
  getKeycloakTest,
  getTestContext,
  signInTest,
} from "../../../_test/utils.ts"
import type { KeycloakFakeAccount } from "../../../tools/keycloakClient/KeycloakFakeClient.ts"
import { apiRouter } from "../../router.ts"

const createKeycloakAccountTest = (
  account: Partial<KeycloakFakeAccount> = {},
): KeycloakFakeAccount => {
  const id = crypto.randomUUIDv7()
  const accountCreated: KeycloakFakeAccount = {
    id,
    displayName: "Inès Durand",
    email: `ines-${id}@example.com`,
    isEmailVerified: true,
    isEnabled: true,
    isStaff: false,
    boardAssociationSlugs: new Set(),
    ...account,
  }
  getKeycloakTest().accounts.set(id, accountCreated)
  return accountCreated
}

const startSignIn = async (): Promise<AuthSignInStartOutput> => {
  return await call(apiRouter.auth.signIn.start, undefined, { context: getTestContext() })
}

const getAuthState = async (authorization: AuthAuthorization): Promise<AuthState> => {
  const headers = { authorization }
  return await call(apiRouter.auth.get, { headers }, { context: getTestContext(headers) })
}

const getAssociationNames = async (authorization: AuthAuthorization): Promise<string[]> => {
  const headers = { authorization }
  const { items } = await call(
    apiRouter.association.search,
    { headers, query: {} },
    { context: getTestContext(headers) },
  )
  return items.map((association) => {
    return association.name
  })
}

describe("auth.signIn.complete", () => {
  it("should create a member of the team as a super administrator at their first sign-in", async () => {
    // Arrange - Given
    await createAssociationTest("CNAMUS")
    const input = createKeycloakAccountTest({ isStaff: true })

    // Act - When
    const { authorization } = await signInTest({ userId: input.id })

    // Assert - Then
    const { user: output } = await getAuthState(authorization)
    const expected = {
      id: input.id,
      displayName: input.displayName,
      email: input.email,
      role: "superAdministrator",
    }
    assert.partialDeepStrictEqual(output, expected)
    assert.deepEqual(await getAssociationNames(authorization), ["CNAMUS"])
  })

  it("should give a board member their associations only, ignoring the unknown ones", async () => {
    // Arrange - Given
    await createAssociationTest("CNAMUS")
    await createAssociationTest("ADECAWEB")
    const input = createKeycloakAccountTest({
      boardAssociationSlugs: new Set(["cnamus", "unknown"]),
    })

    // Act - When
    const { authorization } = await signInTest({ userId: input.id })

    // Assert - Then
    const { user } = await getAuthState(authorization)
    const expected = { role: "associationAdministrator", associationNames: ["CNAMUS"] }
    assert.strictEqual(user.role, expected.role)
    assert.deepEqual(await getAssociationNames(authorization), expected.associationNames)
  })

  it('should return "FORBIDDEN" to a person who manages nothing, and never create them', async () => {
    // Arrange - Given
    const alice = await createAuthTest({ displayName: "Alice", role: "superAdministrator" })
    const input = createKeycloakAccountTest({ boardAssociationSlugs: new Set(["unknown"]) })

    // Act - When
    const output = signInTest({ userId: input.id })

    // Assert - Then
    const expected = new ORPCError("FORBIDDEN", {
      message: "This account manages no association.",
    })
    await assert.rejects(output, expected)
    const headers = { authorization: alice.authorization }
    const { items } = await call(
      apiRouter.user.search,
      { headers, query: {} },
      { context: getTestContext(headers) },
    )
    const expectedUserIds = [alice.userId]
    assert.deepEqual(
      items.map((user) => {
        return user.id
      }),
      expectedUserIds,
    )
  })

  it("should end every session and right of a person who manages nothing anymore", async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const alice = await createAuthTest({ role: "superAdministrator" })
    const bob = await createAuthTest({ associationIds: [cnamus.id] })
    getKeycloakTest().getAccount(bob.userId).boardAssociationSlugs.clear()

    // Act - When
    const output = signInTest(bob)

    // Assert - Then
    await assert.rejects(output, { code: "FORBIDDEN" })
    await assert.rejects(getAuthState(bob.authorization), new ORPCError("UNAUTHORIZED"))
    const history = await getHistoryTest({
      superAdministrator: alice,
      entityTable: "User",
      entityId: bob.userId,
    })
    const expected = [
      {
        action: "update",
        field: "associations",
        oldValue: ["CNAMUS"],
        newValue: [],
        modifiedBy: null,
      },
    ]
    assert.deepEqual(history, expected)
  })

  it("should copy the name and the email Keycloak has, and record the change", async () => {
    // Arrange - Given
    const alice = await createAuthTest({ role: "superAdministrator" })
    const bob = await createAuthTest({ displayName: "Bob", email: "bob@example.com" })
    const account = getKeycloakTest().getAccount(bob.userId)
    account.displayName = "Robert"
    account.email = "robert@example.com"

    // Act - When
    const { authorization } = await signInTest(bob)

    // Assert - Then
    const { user } = await getAuthState(authorization)
    const expected = { displayName: "Robert", email: "robert@example.com" }
    assert.partialDeepStrictEqual(user, expected)
    const history = await getHistoryTest({
      superAdministrator: alice,
      entityTable: "User",
      entityId: bob.userId,
    })
    const change = { action: "update", modifiedBy: null }
    const expectedHistory = [
      { ...change, field: "email", oldValue: "bob@example.com", newValue: "robert@example.com" },
      { ...change, field: "displayName", oldValue: "Bob", newValue: "Robert" },
    ]
    assert.deepEqual(new Set(history), new Set(expectedHistory))
  })

  it("should take an email from the user who had it before", async () => {
    // Arrange - Given
    const bob = await createAuthTest({ email: "shared@example.com" })
    getKeycloakTest().getAccount(bob.userId).email = null
    const input = createKeycloakAccountTest({ isStaff: true, email: "shared@example.com" })

    // Act - When
    const { authorization } = await signInTest({ userId: input.id })

    // Assert - Then
    const output = [await getAuthState(authorization), await getAuthState(bob.authorization)].map(
      ({ user }) => {
        return user.email
      },
    )
    const expected = ["shared@example.com", null]
    assert.deepEqual(output, expected)
  })

  it("should save the language and the timezone of the browser", async () => {
    // Arrange - Given
    const input = createKeycloakAccountTest({ isStaff: true })

    // Act - When
    const { authorization } = await signInTest({
      userId: input.id,
      i18nLocale: "en-GB",
      timezone: TimezoneListedZod.parse("Europe/London"),
    })

    // Assert - Then
    const { user: output } = await getAuthState(authorization)
    const expected = { i18nLocale: "en-GB", timezone: "Europe/London" }
    assert.partialDeepStrictEqual(output, expected)
  })

  it("should keep the timezone the user chose", async () => {
    // Arrange - Given
    const alice = await createAuthTest()
    const headers = { authorization: alice.authorization }
    await call(
      apiRouter.auth.updateTimezone,
      { headers, body: { timezone: "Indian/Reunion", timezoneAutoDetected: false } },
      { context: getTestContext(headers) },
    )

    // Act - When
    const { authorization } = await signInTest({
      ...alice,
      timezone: TimezoneListedZod.parse("Europe/London"),
    })

    // Assert - Then
    const { user } = await getAuthState(authorization)
    const expected = "Indian/Reunion"
    assert.strictEqual(user.timezone, expected)
  })

  const SIGN_INS_INVALID = [
    ["a code Keycloak never gave", { code: "unknown-code" }],
    ["the nonce of another sign-in", { nonce: "another-nonce" }],
    ["the code verifier of another sign-in", { codeVerifier: "another-code-verifier" }],
  ] as const
  it.each(SIGN_INS_INVALID)('should return "UNAUTHORIZED" for %s', async (_reason, invalid) => {
    // Arrange - Given
    const alice = await createUserTest({ role: "superAdministrator" })
    const { authorizationURL, nonce, codeVerifier } = await startSignIn()
    const input: ApiInputs["auth"]["signIn"]["complete"] = {
      body: {
        code: getKeycloakTest().authorize(authorizationURL, alice.userId),
        nonce,
        codeVerifier,
        i18nLocale: I18N_LOCALE_DEFAULT,
        timezone: TIMEZONE_DEFAULT,
        ...invalid,
      },
    }

    // Act - When
    const output = call(apiRouter.auth.signIn.complete, input, { context: getTestContext() })

    // Assert - Then
    const expected = new ORPCError("UNAUTHORIZED", {
      message: "The sign-in is invalid or too old.",
    })
    await assert.rejects(output, expected)
  })
})

describe("auth.signIn.start", () => {
  it("should prepare each sign-in with its own secrets", async () => {
    // Arrange - Given
    const signIn = await startSignIn()

    // Act - When
    const signInOther = await startSignIn()

    // Assert - Then
    const output = new Set([
      signIn.state,
      signIn.nonce,
      signIn.codeVerifier,
      signInOther.state,
      signInOther.nonce,
      signInOther.codeVerifier,
    ]).size
    const expected = 6
    assert.strictEqual(output, expected)
  })
})
