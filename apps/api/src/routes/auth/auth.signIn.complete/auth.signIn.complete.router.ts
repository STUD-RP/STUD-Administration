import { ORPCError } from "@orpc/server"
import { encrypt } from "@repo/utils/crypto"
import { calculateDate } from "@repo/utils/date"
import { ENCRYPTION_KEY } from "../../../configuration.ts"
import { generateAuthToken, hashAuthToken } from "../../../domain/AuthUser/authToken.ts"
import { USER_SESSION_REFRESH_INTERVAL } from "../../../domain/AuthUser/refreshUserSession.ts"
import { syncUser } from "../../../domain/AuthUser/syncUser.ts"
import { publicProcedure } from "../../../oRPC.ts"
import { database } from "../../../tools/database/database.ts"
import { getUserInfo } from "../../../tools/getUserInfo.ts"
import { keycloakClient } from "../../../tools/keycloakClient/index.ts"
import { updateUserPreferences } from "../updateUserPreferences.ts"

export const authSignInCompleteRouter = publicProcedure.auth.signIn.complete.handler(
  async ({ input, context }) => {
    const { code, nonce, codeVerifier, i18nLocale, timezone } = input.body
    const { now } = context

    const keycloakSession = await keycloakClient.current.openSession({ code, nonce, codeVerifier })
    if (keycloakSession == null) {
      throw new ORPCError("UNAUTHORIZED", { message: "The sign-in is invalid or too old." })
    }
    const { identity, refreshToken, expiresAt } = keycloakSession
    const { operatingSystemName, browserName } = await getUserInfo({ context })

    const token = generateAuthToken()
    const isAllowed = await database.transaction().execute(async (transaction) => {
      const isUserAllowed = await syncUser({
        transaction,
        identity,
        connection: { at: now, operatingSystemName, browserName },
      })
      if (!isUserAllowed) {
        return false
      }

      await transaction
        .deleteFrom("UserSession")
        .where("UserSession.expiresAt", "<=", now)
        .executeTakeFirst()
      await transaction
        .insertInto("UserSession")
        .values({
          userId: identity.userId,
          tokenHash: hashAuthToken(token),
          refreshTokenEncrypted: encrypt(refreshToken, ENCRYPTION_KEY),
          operatingSystemName,
          browserName,
          refreshAt: calculateDate({
            date: new Date(now),
            duration: USER_SESSION_REFRESH_INTERVAL,
          }),
          expiresAt,
        })
        .executeTakeFirst()

      const { timezoneAutoDetected } = await transaction
        .selectFrom("User")
        .select("User.timezoneAutoDetected")
        .where("User.id", "=", identity.userId)
        .executeTakeFirstOrThrow()
      if (timezoneAutoDetected) {
        await updateUserPreferences({
          transaction,
          userId: identity.userId,
          preferences: { i18nLocale, timezone },
        })
      }
      return true
    })
    if (!isAllowed) {
      throw new ORPCError("FORBIDDEN", { message: "This account manages no association." })
    }
    return { token }
  },
)
