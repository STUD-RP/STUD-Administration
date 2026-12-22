import crypto from "node:crypto"
import { publicProcedure } from "../../../oRPC.ts"
import { keycloakClient } from "../../../tools/keycloakClient/index.ts"

const SECRET_RANDOM_BYTES = 32

const generateSecret = (): string => {
  return crypto.randomBytes(SECRET_RANDOM_BYTES).toString("base64url")
}

export const authSignInStartRouter = publicProcedure.auth.signIn.start.handler(() => {
  const secrets = {
    state: generateSecret(),
    nonce: generateSecret(),
    codeVerifier: generateSecret(),
  }
  return { ...secrets, authorizationURL: keycloakClient.current.getAuthorizationURL(secrets) }
})
