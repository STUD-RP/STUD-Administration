import { QueueManager } from "@boringnode/queue"
import { call } from "@orpc/server"
import type { EmailInput } from "@repo/models/Email"
import { I18N_LOCALE_DEFAULT, TIMEZONE_DEFAULT } from "@repo/models/I18n"
import assert from "node:assert/strict"
import { describe, it } from "bun:test"
import type { ApiInputs } from "../../../_test/utils.ts"
import {
  createAuthTest,
  createClassicUserTest,
  getTestContext,
  getUserPasswordResetToken,
  signInClassicTest,
} from "../../../_test/utils.ts"
import { SendEmailJob } from "../../../jobs/SendEmailJob.ts"
import { apiRouter } from "../../router.ts"

const buildInput = (email: string): ApiInputs["auth"]["password"]["forgot"] => {
  return {
    body: {
      email,
      i18nLocale: I18N_LOCALE_DEFAULT,
      timezone: TIMEZONE_DEFAULT,
    },
  }
}

describe("auth.password.forgot", () => {
  it("should silently succeed without sending an email when the email is unknown", async () => {
    // Arrange - Given
    const fake = QueueManager.fake()
    const input = buildInput("unknown@example.com")
    const context = getTestContext()

    // Act - When
    const output = await call(apiRouter.auth.password.forgot, input, { context })

    // Assert - Then
    const expected = undefined
    assert.strictEqual(output, expected)
    fake.assertNothingPushed()
  })

  it("should email a password reset token to the user", async () => {
    // Arrange - Given
    const fake = QueueManager.fake()
    const user = await createClassicUserTest({ password: "password-test" })
    const input = buildInput(user.email)
    const context = getTestContext()

    // Act - When
    await call(apiRouter.auth.password.forgot, input, { context })

    // Assert - Then
    const passwordResetToken = await getUserPasswordResetToken(user.userId)
    fake.assertPushed(SendEmailJob, {
      payload: (payload: EmailInput) => {
        return (
          payload.type === "AuthPasswordReset" &&
          payload.toEmail === user.email &&
          payload.input.passwordResetToken === passwordResetToken
        )
      },
    })
    fake.assertPushedCount(1)
  })

  it("should let an invited user who never chose a password choose one", async () => {
    // Arrange - Given
    QueueManager.fake()
    const alice = await createAuthTest({ role: "superAdministrator" })
    const email = "bob@example.com"
    const { id: bobId } = await call(
      apiRouter.user.create,
      {
        body: { displayName: "Bob", email, role: "associationAdministrator", associationIds: [] },
        headers: { authorization: alice.authorization },
      },
      { context: getTestContext({ authorization: alice.authorization }) },
    )
    const invitationToken = await getUserPasswordResetToken(bobId)
    const input = buildInput(email)

    // Act - When
    await call(apiRouter.auth.password.forgot, input, { context: getTestContext() })

    // Assert - Then
    const passwordResetToken = await getUserPasswordResetToken(bobId)
    assert.notStrictEqual(passwordResetToken, invitationToken)
    const password = "bob-password"
    await call(
      apiRouter.auth.password.reset,
      { body: { token: passwordResetToken, password } },
      { context: getTestContext() },
    )
    await signInClassicTest({ email, password })
  })
})
