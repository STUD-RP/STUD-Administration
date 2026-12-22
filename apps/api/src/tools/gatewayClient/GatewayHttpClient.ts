import type { EventPublished } from "@repo/models/Event"
import ky, { isHTTPError } from "ky"
import { keycloakClient } from "../keycloakClient/index.ts"
import type { GatewayClient } from "./GatewayClient.ts"

const HTTP_STATUS_UNAUTHORIZED = 401

export interface GatewayHttpClientOptions {
  gatewayURL: string
}

export class GatewayHttpClient implements GatewayClient {
  private readonly gatewayURL: string

  public constructor(options: GatewayHttpClientOptions) {
    this.gatewayURL = options.gatewayURL
  }

  /**
   * The gateway refuses a token that Keycloak no longer recognizes, so the next attempt asks for another one.
   */
  public async publishEvent(event: EventPublished): Promise<void> {
    const serviceToken = await keycloakClient.current.getServiceToken()
    try {
      await ky.post(`${this.gatewayURL}/api/events`, {
        headers: { authorization: `Bearer ${serviceToken}` },
        json: event,
      })
    } catch (error) {
      if (isHTTPError(error) && error.response.status === HTTP_STATUS_UNAUTHORIZED) {
        keycloakClient.current.discardServiceToken(serviceToken)
      }
      throw error
    }
  }
}
