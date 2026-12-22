import { decrypt } from "@repo/utils/crypto"
import { runIndependentTasks } from "@repo/utils/function"
import type { Selectable } from "kysely"
import type { UserSession } from "../../../tools/database/codegen.ts"
import { ENCRYPTION_KEY } from "../../../configuration.ts"
import { authenticatedProcedure } from "../../../oRPC.ts"
import { database } from "../../../tools/database/database.ts"
import { keycloakClient } from "../../../tools/keycloakClient/index.ts"

/**
 * The person is signed out here even when Keycloak is unreachable, where a session nobody refreshes ends by itself.
 */
const endKeycloakSessions = async (
  sessions: Array<Pick<Selectable<UserSession>, "id" | "refreshTokenEncrypted">>,
): Promise<void> => {
  const tasks = sessions.map(({ id, refreshTokenEncrypted }) => {
    const endKeycloakSession = async (): Promise<void> => {
      await keycloakClient.current.endSession(decrypt(refreshTokenEncrypted, ENCRYPTION_KEY))
    }
    return [`end the Keycloak session of "${id}"`, endKeycloakSession] as const
  })
  await runIndependentTasks(Object.fromEntries(tasks))
}

export const authSignOutRouter = {
  bySessionId: authenticatedProcedure.auth.signOut.bySessionId.handler(
    async ({ context, input }) => {
      const sessions = await database
        .deleteFrom("UserSession")
        .where("UserSession.id", "=", input.params.sessionId)
        .where("UserSession.userId", "=", context.auth.userId)
        .returning(["UserSession.id", "UserSession.refreshTokenEncrypted"])
        .execute()
      await endKeycloakSessions(sessions)
    },
  ),

  allSessions: authenticatedProcedure.auth.signOut.allSessions.handler(async ({ context }) => {
    const sessions = await database
      .deleteFrom("UserSession")
      .where("UserSession.userId", "=", context.auth.userId)
      .returning(["UserSession.id", "UserSession.refreshTokenEncrypted"])
      .execute()
    await endKeycloakSessions(sessions)
  }),
}
