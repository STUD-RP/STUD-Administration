import type { EventPublished } from "@repo/models/Event"
import type { GatewayClient } from "./GatewayClient.ts"
import { restoreGatewayClient, setGatewayClient } from "./index.ts"

export class GatewayFakeClient implements GatewayClient {
  private readonly publishedEvents: EventPublished[] = []

  public static fake(): GatewayFakeClient {
    const client = new GatewayFakeClient()
    setGatewayClient(client)
    return client
  }

  public static restore(): void {
    restoreGatewayClient()
  }

  public async publishEvent(event: EventPublished): Promise<void> {
    this.publishedEvents.push(event)
  }

  public getPublishedEvents(): readonly EventPublished[] {
    return this.publishedEvents
  }
}
