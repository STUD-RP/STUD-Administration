import crypto from "node:crypto"
import { PASSWORD_RESET_TOKEN_DURATION } from "@repo/models/AuthUser"
import { emailBase } from "@repo/models/Email"
import { calculateDate } from "@repo/utils/date"
import { SendEmailJob } from "../../../jobs/SendEmailJob.ts"
import { publicProcedure } from "../../../oRPC.ts"
import { database } from "../../../tools/database/database.ts"

export const authPasswordForgotRouter = publicProcedure.auth.password.forgot.handler(
  async ({ input, context }) => {
    const { email, i18nLocale, timezone } = input.body

    const passwordResetToken = crypto.randomUUIDv7()
    const passwordResetTokenExpirationDate = calculateDate({
      date: new Date(context.now),
      duration: PASSWORD_RESET_TOKEN_DURATION,
    })
    const user = await database
      .updateTable("User")
      .set({
        passwordResetToken,
        passwordResetTokenExpirationDate,
      })
      .where("User.email", "=", email)
      .returning(["User.id", "User.displayName"])
      .executeTakeFirst()
    if (user == null) {
      return
    }

    await SendEmailJob.dispatch({
      type: "AuthPasswordReset",
      input: {
        ...emailBase({ i18nLocale, timezone }),
        userDisplayName: user.displayName,
        passwordResetToken,
        passwordResetTokenExpirationDate,
        durationAmount: PASSWORD_RESET_TOKEN_DURATION.amount,
        durationUnit: PASSWORD_RESET_TOKEN_DURATION.unit,
      },
      toEmail: email,
      userId: user.id,
    })
  },
)
