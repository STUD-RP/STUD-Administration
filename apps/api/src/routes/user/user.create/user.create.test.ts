import { call, ORPCError } from "@orpc/server"
import type { UserCreate, UserSearchItem } from "@repo/models/AuthUser"
import { USER_INVITATION_TOKEN_DURATION } from "@repo/models/AuthUser"
import type { EmailInput } from "@repo/models/Email"
import { emailBase } from "@repo/models/Email"
import { calculateDate } from "@repo/utils/date"
import crypto from "node:crypto"
import { setTimeout } from "node:timers/promises"
import assert from "node:assert/strict"
import { describe, it } from "bun:test"
import type { ApiInputs, CreateAuthTestOutput } from "../../../_test/utils.ts"
import {
  createAssociationTest,
  createAuthTest,
  createClassicUserTest,
  getHistoryTest,
  getTestContext,
  getUserEmailPendingToken,
  getUserPasswordResetToken,
  runQueuedJobsTest,
  signInClassicTest,
} from "../../../_test/utils.ts"
import { EmailFakeClient } from "../../../tools/emailClient/EmailFakeClient.ts"
import { apiRouter } from "../../router.ts"

const BOB = {
  displayName: "Bob",
  email: "bob@example.com",
  role: "associationAdministrator",
  associationIds: [],
} as const satisfies UserCreate

const EMAIL_RACES_COUNT = 100
const EMAIL_RACES_OFFSETS_COUNT = 25

const verifyEmailAfter = async (
  emailPendingToken: string,
  offsetMilliseconds: number,
): Promise<void> => {
  await setTimeout(offsetMilliseconds)
  await call(
    apiRouter.auth.email.verify,
    { query: { token: emailPendingToken } },
    { context: getTestContext() },
  )
}

const getRefusalCodes = (outcomes: Array<PromiseSettledResult<unknown>>): string[] => {
  return outcomes.flatMap((outcome) => {
    if (outcome.status === "fulfilled") {
      return []
    }
    const reason: unknown = outcome.reason
    return [String(reason instanceof ORPCError ? reason.code : reason)]
  })
}

const buildInput = (
  administrator: CreateAuthTestOutput,
  user: Partial<UserCreate> = {},
): ApiInputs["user"]["create"] => {
  return {
    body: { ...BOB, ...user },
    headers: { authorization: administrator.authorization },
  }
}

const searchUsers = async (superAdministrator: CreateAuthTestOutput): Promise<UserSearchItem[]> => {
  const input: ApiInputs["user"]["search"] = {
    headers: { authorization: superAdministrator.authorization },
    query: {},
  }
  const { items } = await call(apiRouter.user.search, input, {
    context: getTestContext(input.headers),
  })
  return items
}

const getUserEmails = async (
  superAdministrator: CreateAuthTestOutput,
): Promise<Set<UserSearchItem["email"]>> => {
  const users = await searchUsers(superAdministrator)
  return new Set(
    users.map((user) => {
      return user.email
    }),
  )
}

describe("user.create", () => {
  it('should return "UNAUTHORIZED" when no authorization header is provided', async () => {
    // Arrange - Given
    const input: ApiInputs["user"]["create"] = { body: BOB, headers: {} }
    const context = getTestContext(input.headers)

    // Act - When
    const output = call(apiRouter.user.create, input, { context })

    // Assert - Then
    const expected = new ORPCError("UNAUTHORIZED")
    await assert.rejects(output, expected)
  })

  it('should return "FORBIDDEN" to an association administrator, creating and inviting nobody', async () => {
    // Arrange - Given
    const emailFakeClient = EmailFakeClient.fake()
    const cnamus = await createAssociationTest("CNAMUS")
    const alice = await createAuthTest({ displayName: "Alice", role: "superAdministrator" })
    const carol = await createAuthTest({ displayName: "Carol", associationIds: [cnamus.id] })
    const input = buildInput(carol, { associationIds: [cnamus.id] })
    const context = getTestContext(input.headers)

    // Act - When
    const output = call(apiRouter.user.create, input, { context })

    // Assert - Then
    const expected = new ORPCError("FORBIDDEN", {
      message: 'Only a "superAdministrator" creates users.',
    })
    await assert.rejects(output, expected)
    const expectedEmails = new Set([alice.email, carol.email])
    assert.deepEqual(await getUserEmails(alice), expectedEmails)
    await runQueuedJobsTest()
    assert.deepEqual(emailFakeClient.getSentEmails(), [])
  })

  it('should return "FORBIDDEN" to a super administrator who was demoted since they signed in', async () => {
    // Arrange - Given
    const alice = await createAuthTest({ displayName: "Alice", role: "superAdministrator" })
    const carol = await createAuthTest({ displayName: "Carol", role: "superAdministrator" })
    await call(
      apiRouter.user.updateRole,
      {
        body: { userIds: [carol.userId], role: "associationAdministrator" },
        headers: { authorization: alice.authorization },
      },
      { context: getTestContext({ authorization: alice.authorization }) },
    )
    const input = buildInput(carol)
    const context = getTestContext(input.headers)

    // Act - When
    const output = call(apiRouter.user.create, input, { context })

    // Assert - Then
    const expected = new ORPCError("FORBIDDEN", {
      message: 'Only a "superAdministrator" creates users.',
    })
    await assert.rejects(output, expected)
  })

  it('should return "CONFLICT" when the email belongs to another user, whatever its case, and invite nobody', async () => {
    // Arrange - Given
    const emailFakeClient = EmailFakeClient.fake()
    const alice = await createAuthTest({ displayName: "Alice", role: "superAdministrator" })
    await createClassicUserTest({ password: "password-test", email: BOB.email })
    const input = buildInput(alice, { email: BOB.email.toUpperCase() })
    const context = getTestContext(input.headers)

    // Act - When
    const output = call(apiRouter.user.create, input, { context })

    // Assert - Then
    const expected = new ORPCError("CONFLICT", {
      message: "The provided email is already in use.",
    })
    await assert.rejects(output, expected)
    const expectedEmails = new Set([alice.email, BOB.email])
    assert.deepEqual(await getUserEmails(alice), expectedEmails)
    await runQueuedJobsTest()
    assert.deepEqual(emailFakeClient.getSentEmails(), [])
  })

  it('should return "NOT_FOUND" when an association does not exist, creating and inviting nobody', async () => {
    // Arrange - Given
    const emailFakeClient = EmailFakeClient.fake()
    const cnamus = await createAssociationTest("CNAMUS")
    const alice = await createAuthTest({ displayName: "Alice", role: "superAdministrator" })
    const input = buildInput(alice, { associationIds: [cnamus.id, crypto.randomUUIDv7()] })
    const context = getTestContext(input.headers)

    // Act - When
    const output = call(apiRouter.user.create, input, { context })

    // Assert - Then
    const expected = new ORPCError("NOT_FOUND", {
      message: "At least one association does not exist.",
    })
    await assert.rejects(output, expected)
    const expectedEmails = new Set([alice.email])
    assert.deepEqual(await getUserEmails(alice), expectedEmails)
    await runQueuedJobsTest()
    assert.deepEqual(emailFakeClient.getSentEmails(), [])
  })

  it('should return "BAD_REQUEST" for a super administrator with associations', async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const alice = await createAuthTest({ displayName: "Alice", role: "superAdministrator" })
    const input = buildInput(alice, { role: "superAdministrator", associationIds: [cnamus.id] })
    const context = getTestContext(input.headers)

    // Act - When
    const output = call(apiRouter.user.create, input, { context })

    // Assert - Then
    const expected = { code: "BAD_REQUEST" }
    await assert.rejects(output, expected)
  })

  it("should create an association administrator with their associations", async () => {
    // Arrange - Given
    const adecaweb = await createAssociationTest("ADECAWEB")
    const cnamus = await createAssociationTest("CNAMUS")
    await createAssociationTest("BDE")
    const alice = await createAuthTest({ displayName: "Alice", role: "superAdministrator" })
    const input = buildInput(alice, { associationIds: [cnamus.id, adecaweb.id, cnamus.id] })
    const context = getTestContext(input.headers)

    // Act - When
    const { id } = await call(apiRouter.user.create, input, { context })

    // Assert - Then
    const output = await call(
      apiRouter.user.get,
      { params: { id }, headers: input.headers },
      { context },
    )
    const expected = {
      id,
      displayName: BOB.displayName,
      email: BOB.email,
      role: BOB.role,
      associations: [adecaweb, cnamus],
    }
    assert.deepEqual(output, expected)
  })

  for (const role of ["superAdministrator", "associationAdministrator"] as const) {
    it(`should create a user with the role "${role}" without any association`, async () => {
      // Arrange - Given
      const alice = await createAuthTest({ displayName: "Alice", role: "superAdministrator" })
      const input = buildInput(alice, { role })
      const context = getTestContext(input.headers)

      // Act - When
      const { id } = await call(apiRouter.user.create, input, { context })

      // Assert - Then
      const user = await call(
        apiRouter.user.get,
        { params: { id }, headers: input.headers },
        { context },
      )
      const output = { role: user.role, associations: user.associations }
      const expected = { role, associations: [] }
      assert.deepEqual(output, expected)
    })
  }

  it("should invite the user by email, in the language and timezone of the super administrator", async () => {
    // Arrange - Given
    const emailFakeClient = EmailFakeClient.fake()
    const alice = await createAuthTest({ displayName: "Alice", role: "superAdministrator" })
    const headers = { authorization: alice.authorization }
    const i18nLocale = "en-GB"
    const timezone = "Europe/London"
    await call(
      apiRouter.auth.updateI18nLocale,
      { body: { i18nLocale }, headers },
      { context: getTestContext(headers) },
    )
    await call(
      apiRouter.auth.updateTimezone,
      { body: { timezone, timezoneAutoDetected: false }, headers },
      { context: getTestContext(headers) },
    )
    const input = buildInput(alice)
    const context = getTestContext(input.headers)

    // Act - When
    const { id } = await call(apiRouter.user.create, input, { context })

    // Assert - Then
    const passwordResetToken = await getUserPasswordResetToken(id)
    await runQueuedJobsTest()
    const expectedEmails: EmailInput[] = [
      {
        type: "AuthInvitation",
        input: {
          ...emailBase({ i18nLocale, timezone }),
          userDisplayName: BOB.displayName,
          passwordResetToken,
          durationAmount: USER_INVITATION_TOKEN_DURATION.amount,
          durationUnit: USER_INVITATION_TOKEN_DURATION.unit,
        },
        toEmail: BOB.email,
        userId: id,
      },
    ]
    assert.deepEqual(emailFakeClient.getSentEmails(), expectedEmails)
    const users = await searchUsers(alice)
    const user = users.find((userFound) => {
      return userFound.id === id
    })
    const output = { i18nLocale: user?.i18nLocale, timezone: user?.timezone }
    const expected = { i18nLocale, timezone }
    assert.deepEqual(output, expected)
  })

  it("should let the invited user choose their password until the invitation expires, then sign in", async () => {
    // Arrange - Given
    const now = new Date()
    const alice = await createAuthTest({ displayName: "Alice", role: "superAdministrator" })
    const createInput = buildInput(alice)
    const { id } = await call(apiRouter.user.create, createInput, {
      context: getTestContext(createInput.headers, now),
    })
    const invitationExpirationDate = calculateDate({
      date: new Date(now),
      duration: USER_INVITATION_TOKEN_DURATION,
    })
    const lastValidInstant = new Date(invitationExpirationDate.getTime() - 1)
    const password = "bob-password"
    const input: ApiInputs["auth"]["password"]["reset"] = {
      body: { token: await getUserPasswordResetToken(id), password },
    }

    // Act - When
    const output = await call(apiRouter.auth.password.reset, input, {
      context: getTestContext(undefined, lastValidInstant),
    })

    // Assert - Then
    const expected = { email: BOB.email }
    assert.deepEqual(output, expected)
    await signInClassicTest({ email: BOB.email, password })
  })

  it("should refuse the password of an invited user once the invitation is expired", async () => {
    // Arrange - Given
    const now = new Date()
    const alice = await createAuthTest({ displayName: "Alice", role: "superAdministrator" })
    const createInput = buildInput(alice)
    const { id } = await call(apiRouter.user.create, createInput, {
      context: getTestContext(createInput.headers, now),
    })
    const invitationExpirationDate = calculateDate({
      date: new Date(now),
      duration: USER_INVITATION_TOKEN_DURATION,
    })
    const input: ApiInputs["auth"]["password"]["reset"] = {
      body: { token: await getUserPasswordResetToken(id), password: "bob-password" },
    }

    // Act - When
    const output = call(apiRouter.auth.password.reset, input, {
      context: getTestContext(undefined, invitationExpirationDate),
    })

    // Assert - Then
    const expected = new ORPCError("BAD_REQUEST", {
      message: "The password reset token is expired.",
    })
    await assert.rejects(output, expected)
  })

  it("should cancel the pending change of another user to the same email, keeping their current email", async () => {
    // Arrange - Given
    const alice = await createAuthTest({ displayName: "Alice", role: "superAdministrator" })
    const carol = await createAuthTest({ displayName: "Carol" })
    const carolHeaders = { authorization: carol.authorization }
    await call(
      apiRouter.auth.email.update,
      { body: { email: BOB.email }, headers: carolHeaders },
      { context: getTestContext(carolHeaders) },
    )
    const emailPendingToken = await getUserEmailPendingToken(carol.userId)
    const input = buildInput(alice)
    const context = getTestContext(input.headers)

    // Act - When
    await call(apiRouter.user.create, input, { context })

    // Assert - Then
    const { user } = await call(
      apiRouter.auth.get,
      { headers: carolHeaders },
      { context: getTestContext(carolHeaders) },
    )
    const output = { email: user.email, emailPending: user.emailPending }
    const expected = { email: carol.email, emailPending: null }
    assert.deepEqual(output, expected)
    await assert.rejects(
      call(
        apiRouter.auth.email.verify,
        { query: { token: emailPendingToken } },
        { context: getTestContext() },
      ),
      new ORPCError("BAD_REQUEST", { message: "The email verification token is invalid." }),
    )
  })

  it("should create and invite one user when two super administrators create the same email at the same instant", async () => {
    // Arrange - Given
    const emailFakeClient = EmailFakeClient.fake()
    const alice = await createAuthTest({ displayName: "Alice", role: "superAdministrator" })
    const carol = await createAuthTest({ displayName: "Carol", role: "superAdministrator" })
    const aliceInput = buildInput(alice)
    const carolInput = buildInput(carol)

    // Act - When
    const creations = await Promise.allSettled([
      call(apiRouter.user.create, aliceInput, { context: getTestContext(aliceInput.headers) }),
      call(apiRouter.user.create, carolInput, { context: getTestContext(carolInput.headers) }),
    ])

    // Assert - Then
    const errors = creations.flatMap((creation): unknown[] => {
      return creation.status === "rejected" ? [creation.reason] : []
    })
    const expectedErrors = [
      new ORPCError("CONFLICT", { message: "The provided email is already in use." }),
    ]
    assert.deepEqual(errors, expectedErrors)
    const expectedEmails = new Set([alice.email, carol.email, BOB.email])
    assert.deepEqual(await getUserEmails(alice), expectedEmails)
    await runQueuedJobsTest()
    const output = emailFakeClient.getSentEmails().map((email) => {
      return email.toEmail
    })
    const expected = [BOB.email]
    assert.deepEqual(output, expected)
  })

  it("should give the email to a single user when it is created and verified at the same instant", async () => {
    // Arrange - Given
    const alice = await createAuthTest({ displayName: "Alice", role: "superAdministrator" })
    const races = await Promise.all(
      Array.from({ length: EMAIL_RACES_COUNT }, async (_value, index) => {
        const email = `raced-${index}@example.com`
        const { userId, authorization } = await createAuthTest()
        await call(
          apiRouter.auth.email.update,
          { body: { email }, headers: { authorization } },
          { context: getTestContext({ authorization }) },
        )
        return {
          email,
          emailPendingToken: await getUserEmailPendingToken(userId),
          startOffsetMilliseconds: index % EMAIL_RACES_OFFSETS_COUNT,
        }
      }),
    )

    // Act - When
    const output = await Promise.all(
      races.map(async ({ email, emailPendingToken, startOffsetMilliseconds }) => {
        const createInput = buildInput(alice, { email })
        const [creation, verification] = await Promise.allSettled([
          call(apiRouter.user.create, createInput, {
            context: getTestContext(createInput.headers),
          }),
          verifyEmailAfter(emailPendingToken, startOffsetMilliseconds),
        ])
        return getRefusalCodes([creation, verification])
      }),
    )

    // Assert - Then
    for (const refusalCodes of output) {
      const expected = refusalCodes.includes("CONFLICT") ? ["CONFLICT"] : ["BAD_REQUEST"]
      assert.deepEqual(refusalCodes, expected)
    }
  })

  it("should record the creation in the history of the user", async () => {
    // Arrange - Given
    const alice = await createAuthTest({ role: "superAdministrator" })
    const input: ApiInputs["user"]["create"] = {
      body: BOB,
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    const { id } = await call(apiRouter.user.create, input, { context })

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
