import { GATEWAY_URL } from "../../configuration.ts"
import type { GatewayClient } from "./GatewayClient.ts"
import { GatewayHttpClient } from "./GatewayHttpClient.ts"

let currentClient: GatewayClient | null = null

const getDefaultClient = (): GatewayClient => {
  return new GatewayHttpClient({ gatewayURL: GATEWAY_URL })
}

export const gatewayClient = {
  get current(): GatewayClient {
    if (currentClient == null) {
      currentClient = getDefaultClient()
    }
    return currentClient
  },
}

export const setGatewayClient = (client: GatewayClient): void => {
  currentClient = client
}

export const restoreGatewayClient = (): void => {
  currentClient = null
}

export type { GatewayClient } from "./GatewayClient.ts"
