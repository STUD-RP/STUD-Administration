import type { AuthState } from "@repo/models/AuthUser"
import { decrypt, encrypt } from "@repo/utils/crypto"
import type { Duration } from "@repo/utils/date"
import { calculateDate } from "@repo/utils/date"
import { ENCRYPTION_KEY } from "../../configuration.ts"
import { database } from "../../tools/database/database.ts"
import { keycloakClient } from "../../tools/keycloakClient/index.ts"
import { syncUser } from "./syncUser.ts"

/**
 * How long a right removed in Keycloak still works here, at most. Keycloak ends a session left alone for 30 minutes, so an active one is refreshed well before.
 */
export const USER_SESSION_REFRESH_INTERVAL = {
  amount: 10,
  unit: "minute",
} as const satisfies Duration

export const USER_SESSION_REFRESH_RETRY_DELAY = {
  amount: 1,
  unit: "minute",
} as const satisfies Duration

export interface RefreshUserSessionInput {
  sessionId: AuthState["sessionId"]
  now: Date
}

/**
 * Renews a session, or deletes it when Keycloak refuses to.
 *
 * Using a refresh token twice ends the session of the person, so the requests that arrive together wait for the row lock, then find the session already refreshed. Locking the user first keeps the roles read here from overwriting a change made meanwhile.
 */
export const refreshUserSession = async (input: RefreshUserSessionInput): Promise<void> => {
  const { sessionId, now } = input
  await database.transaction().execute(async (transaction) => {
    const session = await transaction
      .selectFrom("UserSession")
      .select([
        "UserSession.userId",
        "UserSession.refreshTokenEncrypted",
        "UserSession.operatingSystemName",
        "UserSession.browserName",
      ])
      .where("UserSession.id", "=", sessionId)
      .where("UserSession.refreshAt", "<=", now)
      .forNoKeyUpdate()
      .executeTakeFirst()
    if (session == null) {
      return
    }
    await transaction
      .selectFrom("User")
      .select("User.id")
      .where("User.id", "=", session.userId)
      .forUpdate()
      .executeTakeFirstOrThrow()

    let keycloakSession
    try {
      keycloakSession = await keycloakClient.current.refreshSession(
        decrypt(session.refreshTokenEncrypted, ENCRYPTION_KEY),
      )
    } catch (error) {
      console.error(`Failed to refresh the session "${sessionId}":`, error)
      await transaction
        .updateTable("UserSession")
        .set({
          refreshAt: calculateDate({
            date: new Date(now),
            duration: USER_SESSION_REFRESH_RETRY_DELAY,
          }),
        })
        .where("UserSession.id", "=", sessionId)
        .executeTakeFirst()
      return
    }
    if (keycloakSession == null) {
      await transaction
        .deleteFrom("UserSession")
        .where("UserSession.id", "=", sessionId)
        .executeTakeFirst()
      return
    }

    await transaction
      .updateTable("UserSession")
      .set({
        refreshTokenEncrypted: encrypt(keycloakSession.refreshToken, ENCRYPTION_KEY),
        refreshAt: calculateDate({ date: new Date(now), duration: USER_SESSION_REFRESH_INTERVAL }),
        expiresAt: keycloakSession.expiresAt,
      })
      .where("UserSession.id", "=", sessionId)
      .executeTakeFirst()
    await syncUser({
      transaction,
      identity: keycloakSession.identity,
      connection: {
        at: now,
        operatingSystemName: session.operatingSystemName,
        browserName: session.browserName,
      },
    })
  })
}
