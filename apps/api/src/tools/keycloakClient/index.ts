import { KEYCLOAK_ISSUER, WEB_URL } from "@repo/utils/configuration"
import { ADMIN_SERVICE_SECRET, KEYCLOAK_INTERNAL_URL } from "../../configuration.ts"
import type { KeycloakClient } from "./KeycloakClient.ts"
import { KeycloakHttpClient } from "./KeycloakHttpClient.ts"

let currentClient: KeycloakClient | null = null

const getDefaultClient = (): KeycloakClient => {
  return new KeycloakHttpClient({
    issuer: KEYCLOAK_ISSUER,
    internalURL: KEYCLOAK_INTERNAL_URL,
    serviceSecret: ADMIN_SERVICE_SECRET,
    webURL: WEB_URL,
  })
}

export const keycloakClient = {
  get current(): KeycloakClient {
    if (currentClient == null) {
      currentClient = getDefaultClient()
    }
    return currentClient
  },
}

export const setKeycloakClient = (client: KeycloakClient): void => {
  currentClient = client
}

export const restoreKeycloakClient = (): void => {
  currentClient = null
}

export type * from "./KeycloakClient.ts"
