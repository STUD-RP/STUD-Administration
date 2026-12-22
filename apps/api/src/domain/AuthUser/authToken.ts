import crypto from "node:crypto"
import type { AuthSignInCompleteOutput } from "@repo/models/AuthUser"

const AUTH_TOKEN_RANDOM_BYTES = 32

export const generateAuthToken = (): AuthSignInCompleteOutput["token"] => {
  return crypto.randomBytes(AUTH_TOKEN_RANDOM_BYTES).toString("base64url")
}

/**
 * Only the hash is stored, so reading the database gives no session. A token is random and long, so a fast hash is enough.
 */
export const hashAuthToken = (token: AuthSignInCompleteOutput["token"]): string => {
  return crypto.hash("sha256", token, "base64url")
}
