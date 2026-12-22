import type { EventPublished } from "@repo/models/Event"
import ky from "ky"
import { GATEWAY_URL } from "../../configuration.ts"
import type { GatewayClient } from "./GatewayClient.ts"

export class GatewayHttpClient implements GatewayClient {
  public async publishEvent(event: EventPublished): Promise<void> {
    await ky.post(`${GATEWAY_URL}/api/events`, { json: event })
  }
}
