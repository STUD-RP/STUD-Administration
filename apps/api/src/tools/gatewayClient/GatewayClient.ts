import type { EventPublished } from "@repo/models/Event"

export interface GatewayClient {
  /** Publishing the same event again changes nothing. */
  publishEvent(event: EventPublished): Promise<void>
}
