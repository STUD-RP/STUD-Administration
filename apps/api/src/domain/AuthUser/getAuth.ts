import type { AuthAuthorization, AuthState, User } from "@repo/models/AuthUser"
import { AUTH_TOKEN_TYPE } from "@repo/models/AuthUser"
import type { ORPCContext } from "../../oRPC.ts"
import { database } from "../../tools/database/database.ts"
import { hashAuthToken } from "./authToken.ts"
import { refreshUserSession } from "./refreshUserSession.ts"

export interface GetAuthInput {
  context: ORPCContext
}

export type GetAuthOutput = {
  sessionId: AuthState["sessionId"]
  userId: User["id"]
  role: User["role"]
  authorization: AuthAuthorization
} | null

export const getAuthorizationHeader = (input: GetAuthInput): AuthAuthorization | null => {
  const { context } = input
  const authorization = context.reqHeaders?.get("authorization")
  if (typeof authorization !== "string") {
    return null
  }
  return authorization as AuthAuthorization
}

export const getAuth = async (input: GetAuthInput): Promise<GetAuthOutput> => {
  const { now } = input.context
  const authorization = getAuthorizationHeader(input)
  const [type, token] = authorization?.split(" ") ?? []
  if (authorization == null || type !== AUTH_TOKEN_TYPE || token == null) {
    return null
  }

  const sessionQuery = database
    .selectFrom("UserSession")
    .innerJoin("User", "User.id", "UserSession.userId")
    .select(["UserSession.id", "UserSession.refreshAt", "User.id as userId", "User.role"])
    .where("UserSession.tokenHash", "=", hashAuthToken(token))
    .where("UserSession.expiresAt", ">", now)
  let session = await sessionQuery.executeTakeFirst()
  if (session != null && session.refreshAt <= now) {
    await refreshUserSession({ sessionId: session.id, now })
    session = await sessionQuery.executeTakeFirst()
  }
  if (session == null) {
    return null
  }
  return {
    sessionId: session.id,
    userId: session.userId,
    role: session.role,
    authorization,
  }
}
