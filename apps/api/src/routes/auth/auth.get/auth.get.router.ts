import { authenticatedProcedure } from "../../../oRPC.ts"
import { database } from "../../../tools/database/database.ts"

export const authGetRouter = authenticatedProcedure.auth.get.handler(async ({ context }) => {
  const user = await database
    .selectFrom("User")
    .select([
      "User.id",
      "User.displayName",
      "User.email",
      "User.i18nLocale",
      "User.timezone",
      "User.timezoneAutoDetected",
      "User.theme",
      "User.role",
      "User.createdAt",
    ])
    .where("id", "=", context.auth.userId)
    .executeTakeFirstOrThrow()
  return {
    sessionId: context.auth.sessionId,
    authorization: context.auth.authorization,
    user,
  }
})
