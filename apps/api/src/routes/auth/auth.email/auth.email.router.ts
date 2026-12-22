import crypto from "node:crypto"
import { ORPCError } from "@orpc/server"
import {
  EMAIL_VERIFICATION_TOKEN_DURATION,
  ROUTE_AUTH_WEB_USER,
  USER_EMAIL_CHANGE_STATE_CLEARED,
} from "@repo/models/AuthUser"
import { emailBase } from "@repo/models/Email"
import { API_URL, WEB_URL } from "@repo/utils/configuration"
import { calculateDate } from "@repo/utils/date"
import { runIndependentTasks } from "@repo/utils/function"
import { cancelEmailPendingChanges } from "../../../domain/AuthUser/cancelEmailPendingChanges.ts"
import { insertLogDataUpdate } from "../../../domain/LogData/insertLogDataUpdate.ts"
import { SendEmailJob } from "../../../jobs/SendEmailJob.ts"
import { authenticatedProcedure, publicProcedure } from "../../../oRPC.ts"
import { database } from "../../../tools/database/database.ts"

export const authEmailRouter = {
  update: authenticatedProcedure.auth.email.update.handler(async ({ context, input }) => {
    const { email } = input.body
    const userId = context.auth.authJWT.userId

    const emailAlreadyTaken = await database
      .selectFrom("User")
      .select(["id"])
      .where((expression) => {
        return expression.or([
          expression("email", "=", email),
          expression.and([expression("emailPending", "=", email), expression("email", "is", null)]),
        ])
      })
      .where("id", "!=", userId)
      .executeTakeFirst()
    if (emailAlreadyTaken != null) {
      throw new ORPCError("CONFLICT", {
        message: "The provided email is already in use.",
      })
    }

    const emailPendingToken = crypto.randomUUIDv7()
    const emailPendingTokenExpirationDate = calculateDate({
      date: new Date(context.now),
      duration: EMAIL_VERIFICATION_TOKEN_DURATION,
    })
    const user = await database.transaction().execute(async (transaction) => {
      await cancelEmailPendingChanges({ transaction, email })
      return await transaction
        .updateTable("User")
        .set({
          emailPending: email,
          emailPendingToken,
          emailPendingTokenExpirationDate,
        })
        .where("id", "=", userId)
        .returning(["email", "i18nLocale", "timezone"])
        .executeTakeFirstOrThrow()
    })

    await Promise.all([
      SendEmailJob.dispatch({
        type: "AuthEmailVerify",
        input: {
          ...emailBase(user),
          apiURL: API_URL,
          email,
          emailPendingToken,
          emailPendingTokenExpirationDate,
        },
        toEmail: email,
        userId,
      }),
      runIndependentTasks({
        emailUpdateWarning: async () => {
          if (user.email == null) {
            return
          }
          await SendEmailJob.dispatch({
            type: "AuthEmailUpdateWarning",
            input: {
              ...emailBase(user),
              emailOld: user.email,
              emailPending: email,
            },
            toEmail: user.email,
            userId,
          })
        },
      }),
    ])
  }),
  cancelPending: authenticatedProcedure.auth.email.cancelPending.handler(async ({ context }) => {
    const user = await database
      .updateTable("User")
      .set({
        emailPending: null,
        emailPendingToken: null,
        emailPendingTokenExpirationDate: null,
      })
      .where("id", "=", context.auth.authJWT.userId)
      .where("emailPending", "is not", null)
      .returning(["id"])
      .executeTakeFirst()
    if (user == null) {
      throw new ORPCError("BAD_REQUEST", {
        message: "There is no pending email change to cancel.",
      })
    }
  }),
  verify: publicProcedure.auth.email.verify.handler(async ({ input, context }) => {
    const { token } = input.query
    const { now } = context
    const user = await database
      .selectFrom("User")
      .select(["id", "email", "emailPending", "emailPendingTokenExpirationDate"])
      .where("emailPendingToken", "=", token)
      .executeTakeFirst()
    if (user == null) {
      throw new ORPCError("BAD_REQUEST", {
        message: "The email verification token is invalid.",
      })
    }
    const isValidEmailPendingToken =
      user.emailPendingTokenExpirationDate != null &&
      user.emailPendingTokenExpirationDate.getTime() > now.getTime()
    if (!isValidEmailPendingToken) {
      throw new ORPCError("BAD_REQUEST", {
        message: "The email verification token is expired.",
      })
    }
    if (user.emailPending == null) {
      throw new ORPCError("BAD_REQUEST", {
        message: "There is no pending email to verify.",
      })
    }
    const email = user.emailPending
    await database.transaction().execute(async (transaction) => {
      const verifiedUser = await transaction
        .updateTable("User")
        .set({
          email,
          ...USER_EMAIL_CHANGE_STATE_CLEARED,
        })
        .where("User.id", "=", user.id)
        .where("User.email", "is not distinct from", user.email)
        .where("User.emailPendingToken", "=", token)
        .where("User.emailPending", "=", email)
        .where("User.emailPendingTokenExpirationDate", ">", now)
        .where((expression) => {
          return expression.not(
            expression.exists(
              expression
                .selectFrom("User as EmailHolder")
                .select("EmailHolder.id")
                .where("EmailHolder.email", "=", email)
                .where("EmailHolder.id", "!=", user.id),
            ),
          )
        })
        .returning("User.id")
        .executeTakeFirst()
      if (verifiedUser == null) {
        throw new ORPCError("BAD_REQUEST", {
          message: "The email verification token is invalid.",
        })
      }
      await insertLogDataUpdate({
        transaction,
        table: "User",
        entities: [{ entityId: user.id, oldData: { email: user.email }, newData: { email } }],
        modifiedBy: user.id,
      })
    })
    context.resHeaders?.append("location", new URL(ROUTE_AUTH_WEB_USER, WEB_URL).toString())
  }),
}
