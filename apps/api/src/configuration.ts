import { assertProductionVariables, IS_PRODUCTION, KEYCLOAK_URL } from "@repo/utils/configuration"

assertProductionVariables(["WEB_URL", "KEYCLOAK_URL", "KEYCLOAK_INTERNAL_URL", "GATEWAY_URL"])

export const PORT = Math.trunc(Number(process.env["PORT"] ?? "4500"))
export const HOST = process.env["HOST"] ?? "0.0.0.0"

const getSecret = (name: string): string => {
  const secret = process.env[name] ?? ""
  if (secret.length > 0) {
    return secret
  }
  if (IS_PRODUCTION) {
    throw new Error(`"${name}" is required in production.`)
  }
  return "secret"
}
export const ENCRYPTION_KEY = getSecret("ENCRYPTION_KEY")

/** Proves that a request comes from the gateway, which sends it along with each request. */
export const GATEWAY_SECRET = getSecret("GATEWAY_SECRET")

/** Signs the events that the gateway delivers. */
export const ADMIN_WEBHOOK_SECRET = getSecret("ADMIN_WEBHOOK_SECRET")

export const GATEWAY_URL = process.env["GATEWAY_URL"] ?? "http://localhost:8080"

export const KEYCLOAK_INTERNAL_URL = process.env["KEYCLOAK_INTERNAL_URL"] ?? KEYCLOAK_URL

/** Proves to Keycloak that a request comes from this API. */
export const ADMIN_SERVICE_SECRET = getSecret("ADMIN_SERVICE_SECRET")
