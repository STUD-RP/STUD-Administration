import { ORPCError } from "@orpc/server"
import { AUTH_PROVIDER_CLASSIC } from "@repo/models/AuthUser"
import { passwordHash, passwordNeedsRehash, passwordVerify } from "@repo/utils/crypto"
import { issueAuthSession } from "../../../domain/AuthUser/issueAuthSession.ts"
import { publicProcedure } from "../../../oRPC.ts"
import { database } from "../../../tools/database/database.ts"
import { getUserInfo } from "../../../tools/getUserInfo.ts"
import { updateUserPreferences } from "../updateUserPreferences.ts"

export const authClassicSignInRouter = publicProcedure.auth.classic.signIn.handler(
  async ({ input, context }) => {
    const { email, password, callback, i18nLocale, timezone } = input.body

    const user = await database
      .selectFrom("User")
      .innerJoin("UserAccount", (join) => {
        return join
          .onRef("UserAccount.userId", "=", "User.id")
          .on("UserAccount.provider", "=", AUTH_PROVIDER_CLASSIC)
      })
      .select([
        "User.id",
        "UserAccount.id as userAccountId",
        "UserAccount.information as passwordHash",
      ])
      .where("User.email", "=", email)
      .executeTakeFirst()
    if (user == null) {
      throw new ORPCError("UNAUTHORIZED", {
        message: "Invalid email or password.",
      })
    }

    const isCorrectPassword = await passwordVerify(password, user.passwordHash)
    if (!isCorrectPassword) {
      throw new ORPCError("UNAUTHORIZED", {
        message: "Invalid email or password.",
      })
    }

    if (passwordNeedsRehash(user.passwordHash)) {
      const newPasswordHash = await passwordHash(password)
      await database
        .updateTable("UserAccount")
        .set({ information: newPasswordHash })
        .where("id", "=", user.userAccountId)
        .executeTakeFirst()
    }

    const information = await getUserInfo({ context })
    const { redirectURL } = await issueAuthSession({
      userAccountId: user.userAccountId,
      userId: user.id,
      provider: AUTH_PROVIDER_CLASSIC,
      information,
      callback,
    })

    await database.transaction().execute(async (transaction) => {
      const userAutoDetected = await transaction
        .selectFrom("User")
        .select("User.id")
        .where("User.id", "=", user.id)
        .where("User.timezoneAutoDetected", "=", true)
        .forNoKeyUpdate()
        .executeTakeFirst()
      if (userAutoDetected == null) {
        return
      }
      await updateUserPreferences({
        transaction,
        userId: userAutoDetected.id,
        preferences: { i18nLocale, timezone },
      })
    })

    return { redirectURL }
  },
)
