import { QueueManager } from "@boringnode/queue"
import { call, ORPCError } from "@orpc/server"
import { EMAIL_VERIFICATION_TOKEN_DURATION } from "@repo/models/AuthUser"
import type { EmailInput } from "@repo/models/Email"
import { I18N_LOCALE_DEFAULT, TIMEZONE_DEFAULT } from "@repo/models/I18n"
import assert from "node:assert/strict"
import { describe, it } from "bun:test"
import type { ApiInputs } from "../../../_test/utils.ts"
import {
  createAuthTest,
  getHistoryTest,
  getTestContext,
  getTestContextAfter,
  getUserEmailPendingToken,
  getUserPasswordResetToken,
} from "../../../_test/utils.ts"
import { SendEmailJob } from "../../../jobs/SendEmailJob.ts"
import { apiRouter } from "../../router.ts"

describe("auth.email.update", () => {
  it('should return "UNAUTHORIZED" when no authorization header is provided', async () => {
    // Arrange - Given
    const input: ApiInputs["auth"]["email"]["update"] = {
      body: { email: "new@example.com" },
      headers: {},
    }
    const context = getTestContext(input.headers)

    // Act - When
    const output = call(apiRouter.auth.email.update, input, { context })

    // Assert - Then
    const expected = new ORPCError("UNAUTHORIZED")
    await assert.rejects(output, expected)
  })

  it("should keep the current email, set the pending one and email both addresses", async () => {
    // Arrange - Given
    const fake = QueueManager.fake()
    const alice = await createAuthTest()
    const newEmail = "alice-new@example.com"
    const input: ApiInputs["auth"]["email"]["update"] = {
      body: { email: newEmail },
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    await call(apiRouter.auth.email.update, input, { context })

    // Assert - Then
    const auth = await call(
      apiRouter.auth.get,
      { headers: { authorization: alice.authorization } },
      { context },
    )
    const output = { email: auth.user.email, emailPending: auth.user.emailPending }
    const expected = { email: alice.email, emailPending: newEmail }
    assert.deepEqual(output, expected)
    fake.assertPushed(SendEmailJob, {
      payload: (payload: EmailInput) => {
        return payload.type === "AuthEmailVerify" && payload.toEmail === newEmail
      },
    })
    fake.assertPushed(SendEmailJob, {
      payload: (payload: EmailInput) => {
        return payload.type === "AuthEmailUpdateWarning" && payload.toEmail === alice.email
      },
    })
    fake.assertPushedCount(2)
  })

  it('should return "CONFLICT" when the email belongs to another user', async () => {
    // Arrange - Given
    const alice = await createAuthTest()
    const bob = await createAuthTest()
    const input: ApiInputs["auth"]["email"]["update"] = {
      body: { email: bob.email },
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    const output = call(apiRouter.auth.email.update, input, { context })

    // Assert - Then
    const expected = new ORPCError("CONFLICT", {
      message: "The provided email is already in use.",
    })
    await assert.rejects(output, expected)
  })
})

describe("auth.email.cancelPending", () => {
  it('should return "BAD_REQUEST" when there is no pending email', async () => {
    // Arrange - Given
    const alice = await createAuthTest()
    const input: ApiInputs["auth"]["email"]["cancelPending"] = {
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    const output = call(apiRouter.auth.email.cancelPending, input, { context })

    // Assert - Then
    const expected = new ORPCError("BAD_REQUEST", {
      message: "There is no pending email change to cancel.",
    })
    await assert.rejects(output, expected)
  })

  it("should clear the pending email", async () => {
    // Arrange - Given
    const alice = await createAuthTest()
    const context = getTestContext({ authorization: alice.authorization })
    await call(
      apiRouter.auth.email.update,
      { body: { email: "alice-new@example.com" }, headers: { authorization: alice.authorization } },
      { context },
    )
    const input: ApiInputs["auth"]["email"]["cancelPending"] = {
      headers: { authorization: alice.authorization },
    }

    // Act - When
    await call(apiRouter.auth.email.cancelPending, input, { context })

    // Assert - Then
    const output = await call(
      apiRouter.auth.get,
      { headers: { authorization: alice.authorization } },
      { context },
    )
    const expected = { email: alice.email, emailPending: null }
    assert.deepEqual({ email: output.user.email, emailPending: output.user.emailPending }, expected)
  })
})

describe("auth.email.verify", () => {
  it("should replace the email with the pending one and redirect", async () => {
    // Arrange - Given
    const alice = await createAuthTest()
    const newEmail = "alice-new@example.com"
    await call(
      apiRouter.auth.email.update,
      { body: { email: newEmail }, headers: { authorization: alice.authorization } },
      { context: getTestContext({ authorization: alice.authorization }) },
    )
    const input: ApiInputs["auth"]["email"]["verify"] = {
      query: { token: await getUserEmailPendingToken(alice.userId) },
    }
    const context = getTestContext()

    // Act - When
    await call(apiRouter.auth.email.verify, input, { context })

    // Assert - Then
    const auth = await call(
      apiRouter.auth.get,
      { headers: { authorization: alice.authorization } },
      { context: getTestContext({ authorization: alice.authorization }) },
    )
    const output = {
      email: auth.user.email,
      emailPending: auth.user.emailPending,
      hasLocation: context.resHeaders?.has("location"),
    }
    const expected = { email: newEmail, emailPending: null, hasLocation: true }
    assert.deepEqual(output, expected)
  })

  it("should record the verified email in the history of the user, and never the pending one", async () => {
    // Arrange - Given
    QueueManager.fake()
    const alice = await createAuthTest({ role: "superAdministrator" })
    const headers = { authorization: alice.authorization }
    const emailNew = "alice-new@example.com"
    for (const email of ["alice-pending@example.com", emailNew]) {
      await call(
        apiRouter.auth.email.update,
        { body: { email }, headers },
        { context: getTestContext(headers) },
      )
    }
    const input: ApiInputs["auth"]["email"]["verify"] = {
      query: { token: await getUserEmailPendingToken(alice.userId) },
    }

    // Act - When
    await call(apiRouter.auth.email.verify, input, { context: getTestContext() })

    // Assert - Then
    const output = await getHistoryTest({
      superAdministrator: alice,
      entityTable: "User",
      entityId: alice.userId,
    })
    const expected = [
      {
        action: "update",
        field: "email",
        oldValue: alice.email,
        newValue: emailNew,
        modifiedBy: alice.userId,
      },
    ]
    assert.deepEqual(output, expected)
  })

  it("should refuse to verify bob's pending email once alice owns it, keeping the emails of both", async () => {
    // Arrange - Given
    const pendingEmail = "taken-in-the-meantime@example.com"
    const bob = await createAuthTest()
    await call(
      apiRouter.auth.email.update,
      { body: { email: pendingEmail }, headers: { authorization: bob.authorization } },
      { context: getTestContext({ authorization: bob.authorization }) },
    )
    const input: ApiInputs["auth"]["email"]["verify"] = {
      query: { token: await getUserEmailPendingToken(bob.userId) },
    }
    const alice = await createAuthTest({ email: pendingEmail })

    // Act - When
    const output = call(apiRouter.auth.email.verify, input, { context: getTestContext() })

    // Assert - Then
    const expected = new ORPCError("BAD_REQUEST", {
      message: "The email verification token is invalid.",
    })
    await assert.rejects(output, expected)
    const [bobAuth, aliceAuth] = await Promise.all(
      [bob, alice].map(async ({ authorization }) => {
        return await call(
          apiRouter.auth.get,
          { headers: { authorization } },
          { context: getTestContext({ authorization }) },
        )
      }),
    )
    const emailsOutput = {
      bobEmail: bobAuth?.user.email,
      bobEmailPending: bobAuth?.user.emailPending,
      aliceEmail: aliceAuth?.user.email,
    }
    const emailsExpected = {
      bobEmail: bob.email,
      bobEmailPending: pendingEmail,
      aliceEmail: pendingEmail,
    }
    assert.deepEqual(emailsOutput, emailsExpected)
  })

  it("should verify a pending email equal to the current email", async () => {
    // Arrange - Given
    const alice = await createAuthTest()
    await call(
      apiRouter.auth.email.update,
      { body: { email: alice.email }, headers: { authorization: alice.authorization } },
      { context: getTestContext({ authorization: alice.authorization }) },
    )
    const input: ApiInputs["auth"]["email"]["verify"] = {
      query: { token: await getUserEmailPendingToken(alice.userId) },
    }

    // Act - When
    await call(apiRouter.auth.email.verify, input, { context: getTestContext() })

    // Assert - Then
    const auth = await call(
      apiRouter.auth.get,
      { headers: { authorization: alice.authorization } },
      { context: getTestContext({ authorization: alice.authorization }) },
    )
    const output = { email: auth.user.email, emailPending: auth.user.emailPending }
    const expected = { email: alice.email, emailPending: null }
    assert.deepEqual(output, expected)
  })

  it('should return "BAD_REQUEST" when the token is expired', async () => {
    // Arrange - Given
    const alice = await createAuthTest()
    await call(
      apiRouter.auth.email.update,
      { body: { email: "alice-new@example.com" }, headers: { authorization: alice.authorization } },
      { context: getTestContext({ authorization: alice.authorization }) },
    )
    const input: ApiInputs["auth"]["email"]["verify"] = {
      query: { token: await getUserEmailPendingToken(alice.userId) },
    }
    const context = getTestContextAfter(EMAIL_VERIFICATION_TOKEN_DURATION)

    // Act - When
    const output = call(apiRouter.auth.email.verify, input, { context })

    // Assert - Then
    const expected = new ORPCError("BAD_REQUEST", {
      message: "The email verification token is expired.",
    })
    await assert.rejects(output, expected)
  })

  it("should never verify the pending email with a password reset token", async () => {
    // Arrange - Given
    const alice = await createAuthTest()
    await call(
      apiRouter.auth.email.update,
      { body: { email: "not-owned@example.com" }, headers: { authorization: alice.authorization } },
      { context: getTestContext({ authorization: alice.authorization }) },
    )
    await call(
      apiRouter.auth.password.forgot,
      { body: { email: alice.email, i18nLocale: I18N_LOCALE_DEFAULT, timezone: TIMEZONE_DEFAULT } },
      { context: getTestContext() },
    )
    const input: ApiInputs["auth"]["email"]["verify"] = {
      query: { token: await getUserPasswordResetToken(alice.userId) },
    }
    const context = getTestContext()

    // Act - When
    const output = call(apiRouter.auth.email.verify, input, { context })

    // Assert - Then
    const expected = new ORPCError("BAD_REQUEST", {
      message: "The email verification token is invalid.",
    })
    await assert.rejects(output, expected)
    const auth = await call(
      apiRouter.auth.get,
      { headers: { authorization: alice.authorization } },
      { context: getTestContext({ authorization: alice.authorization }) },
    )
    assert.strictEqual(auth.user.email, alice.email)
  })

  it("should still verify the pending email after a password reset is requested", async () => {
    // Arrange - Given
    const alice = await createAuthTest()
    const newEmail = "alice-new@example.com"
    await call(
      apiRouter.auth.email.update,
      { body: { email: newEmail }, headers: { authorization: alice.authorization } },
      { context: getTestContext({ authorization: alice.authorization }) },
    )
    await call(
      apiRouter.auth.password.forgot,
      { body: { email: alice.email, i18nLocale: I18N_LOCALE_DEFAULT, timezone: TIMEZONE_DEFAULT } },
      { context: getTestContext() },
    )
    const input: ApiInputs["auth"]["email"]["verify"] = {
      query: { token: await getUserEmailPendingToken(alice.userId) },
    }

    // Act - When
    await call(apiRouter.auth.email.verify, input, { context: getTestContext() })

    // Assert - Then
    const auth = await call(
      apiRouter.auth.get,
      { headers: { authorization: alice.authorization } },
      { context: getTestContext({ authorization: alice.authorization }) },
    )
    const output = auth.user.email
    const expected = newEmail
    assert.strictEqual(output, expected)
  })
})
