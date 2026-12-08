import { ORPCError } from "@orpc/server"
import { AUTH_PROVIDER_CLASSIC } from "@repo/models/AuthUser"
import { passwordHash } from "@repo/utils/crypto"
import { publicProcedure } from "../../../oRPC.ts"
import { database } from "../../../tools/database/database.ts"

export const authPasswordResetRouter = publicProcedure.auth.password.reset.handler(
  async ({ input, context }) => {
    const { token, password } = input.body
    const { now } = context

    const user = await database
      .selectFrom("User")
      .select(["User.id", "User.email", "User.passwordResetTokenExpirationDate"])
      .where("User.passwordResetToken", "=", token)
      .executeTakeFirst()
    if (user == null) {
      throw new ORPCError("BAD_REQUEST", {
        message: "The password reset token is invalid.",
      })
    }

    const isValid =
      user.passwordResetTokenExpirationDate != null &&
      user.passwordResetTokenExpirationDate.getTime() > now.getTime()
    if (!isValid) {
      throw new ORPCError("BAD_REQUEST", {
        message: "The password reset token is expired.",
      })
    }

    const passwordHashed = await passwordHash(password)
    await database.transaction().execute(async (transaction) => {
      const resetUser = await transaction
        .updateTable("User")
        .set({
          passwordResetToken: null,
          passwordResetTokenExpirationDate: null,
        })
        .where("User.id", "=", user.id)
        .where("User.passwordResetToken", "=", token)
        .where("User.passwordResetTokenExpirationDate", ">", now)
        .returning("User.id")
        .executeTakeFirst()
      if (resetUser == null) {
        throw new ORPCError("BAD_REQUEST", {
          message: "The password reset token is invalid.",
        })
      }
      await transaction
        .insertInto("UserAccount")
        .values({
          userId: user.id,
          provider: AUTH_PROVIDER_CLASSIC,
          providerAccountId: user.id,
          information: passwordHashed,
        })
        .onConflict((onConflict) => {
          return onConflict.columns(["provider", "providerAccountId"]).doUpdateSet({
            information: passwordHashed,
          })
        })
        .executeTakeFirst()
      await transaction
        .deleteFrom("UserAccountSession")
        .where("userAccountId", "in", (expression) => {
          return expression.selectFrom("UserAccount").select("id").where("userId", "=", user.id)
        })
        .execute()
    })

    return { email: user.email }
  },
)
