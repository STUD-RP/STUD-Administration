import crypto from "node:crypto"
import { call, ORPCError } from "@orpc/server"
import { PASSWORD_RESET_TOKEN_DURATION } from "@repo/models/AuthUser"
import { I18N_LOCALE_DEFAULT, TIMEZONE_DEFAULT } from "@repo/models/I18n"
import assert from "node:assert/strict"
import { describe, it } from "bun:test"
import type { ApiInputs } from "../../../_test/utils.ts"
import {
  createAuthTest,
  getTestContext,
  getTestContextAfter,
  getUserEmailPendingToken,
  getUserPasswordResetToken,
  signInClassicTest,
} from "../../../_test/utils.ts"
import { apiRouter } from "../../router.ts"

const requestPasswordReset = async (email: string): Promise<void> => {
  await call(
    apiRouter.auth.password.forgot,
    { body: { email, i18nLocale: I18N_LOCALE_DEFAULT, timezone: TIMEZONE_DEFAULT } },
    { context: getTestContext() },
  )
}

describe("auth.password.reset", () => {
  it('should return "BAD_REQUEST" when the token is unknown', async () => {
    // Arrange - Given
    const input: ApiInputs["auth"]["password"]["reset"] = {
      body: { token: crypto.randomUUIDv7(), password: "new-password-123" },
    }
    const context = getTestContext()

    // Act - When
    const output = call(apiRouter.auth.password.reset, input, { context })

    // Assert - Then
    const expected = new ORPCError("BAD_REQUEST", {
      message: "The password reset token is invalid.",
    })
    await assert.rejects(output, expected)
  })

  it('should return "BAD_REQUEST" when the token is expired', async () => {
    // Arrange - Given
    const user = await createAuthTest()
    await requestPasswordReset(user.email)
    const input: ApiInputs["auth"]["password"]["reset"] = {
      body: { token: await getUserPasswordResetToken(user.userId), password: "new-password-123" },
    }
    const context = getTestContextAfter(PASSWORD_RESET_TOKEN_DURATION)

    // Act - When
    const output = call(apiRouter.auth.password.reset, input, { context })

    // Assert - Then
    const expected = new ORPCError("BAD_REQUEST", {
      message: "The password reset token is expired.",
    })
    await assert.rejects(output, expected)
  })

  it("should set the new password and revoke every existing session", async () => {
    // Arrange - Given
    const user = await createAuthTest()
    await requestPasswordReset(user.email)
    const newPassword = "new-password-123"
    const input: ApiInputs["auth"]["password"]["reset"] = {
      body: { token: await getUserPasswordResetToken(user.userId), password: newPassword },
    }

    // Act - When
    const output = await call(apiRouter.auth.password.reset, input, {
      context: getTestContext(),
    })

    // Assert - Then
    const expected = { email: user.email }
    assert.deepEqual(output, expected)
    await signInClassicTest({ email: user.email, password: newPassword })
    await assert.rejects(
      call(
        apiRouter.auth.get,
        { headers: { authorization: user.authorization } },
        { context: getTestContext({ authorization: user.authorization }) },
      ),
      new ORPCError("UNAUTHORIZED"),
    )
  })

  it("should never reset the password with an email verification token", async () => {
    // Arrange - Given
    const user = await createAuthTest()
    await call(
      apiRouter.auth.email.update,
      { body: { email: "alice-new@example.com" }, headers: { authorization: user.authorization } },
      { context: getTestContext({ authorization: user.authorization }) },
    )
    const input: ApiInputs["auth"]["password"]["reset"] = {
      body: { token: await getUserEmailPendingToken(user.userId), password: "new-password-123" },
    }
    const context = getTestContext()

    // Act - When
    const output = call(apiRouter.auth.password.reset, input, { context })

    // Assert - Then
    const expected = new ORPCError("BAD_REQUEST", {
      message: "The password reset token is invalid.",
    })
    await assert.rejects(output, expected)
  })

  it("should never reset the password with a link sent to the previous email, once the new email is verified", async () => {
    // Arrange - Given
    const user = await createAuthTest()
    await requestPasswordReset(user.email)
    const passwordResetToken = await getUserPasswordResetToken(user.userId)
    await call(
      apiRouter.auth.email.update,
      { body: { email: "alice-new@example.com" }, headers: { authorization: user.authorization } },
      { context: getTestContext({ authorization: user.authorization }) },
    )
    await call(
      apiRouter.auth.email.verify,
      { query: { token: await getUserEmailPendingToken(user.userId) } },
      { context: getTestContext() },
    )
    const input: ApiInputs["auth"]["password"]["reset"] = {
      body: { token: passwordResetToken, password: "new-password-123" },
    }
    const context = getTestContext()

    // Act - When
    const output = call(apiRouter.auth.password.reset, input, { context })

    // Assert - Then
    const expected = new ORPCError("BAD_REQUEST", {
      message: "The password reset token is invalid.",
    })
    await assert.rejects(output, expected)
  })

  it("should reset the password once when the same token is used twice at the same time", async () => {
    // Arrange - Given
    const user = await createAuthTest()
    await requestPasswordReset(user.email)
    const token = await getUserPasswordResetToken(user.userId)
    const firstInput: ApiInputs["auth"]["password"]["reset"] = {
      body: { token, password: "first-password-123" },
    }
    const secondInput: ApiInputs["auth"]["password"]["reset"] = {
      body: { token, password: "second-password-123" },
    }

    // Act - When
    const results = await Promise.allSettled([
      call(apiRouter.auth.password.reset, firstInput, { context: getTestContext() }),
      call(apiRouter.auth.password.reset, secondInput, { context: getTestContext() }),
    ])

    // Assert - Then
    const output = results
      .map((result) => {
        return result.status
      })
      .toSorted()
    const expected = ["fulfilled", "rejected"]
    assert.deepEqual(output, expected)
    const rejection = results.find((result) => {
      return result.status === "rejected"
    })
    assert.ok(rejection?.reason instanceof ORPCError && rejection.reason.code === "BAD_REQUEST")
  })
})
