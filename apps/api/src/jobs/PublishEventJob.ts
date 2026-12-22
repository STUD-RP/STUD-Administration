import { exponentialBackoff, Job } from "@boringnode/queue"
import type { JobOptions } from "@boringnode/queue/types"
import type { EventPublished } from "@repo/models/Event"
import { gatewayClient } from "../tools/gatewayClient/index.ts"

export class PublishEventJob extends Job<EventPublished> {
  /**
   * The attempts go on for about a week, then the job is kept as failed, so an outage of the gateway never loses an event.
   */
  public static override options = {
    name: "PublishEventJob",
    maxRetries: 175,
    retry: { backoff: exponentialBackoff({ baseDelay: "10s", maxDelay: "1h" }) },
    removeOnComplete: true,
    removeOnFail: false,
  } satisfies JobOptions

  public async execute(): Promise<void> {
    const { id, type } = this.payload
    try {
      await gatewayClient.current.publishEvent(this.payload)
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error)
      console.error(
        `Attempt ${this.context.attempt} to publish the event "${id}" ("${type}") failed: "${reason}".`,
      )
      throw error
    }
  }

  public override async failed(): Promise<void> {
    const { id, type } = this.payload
    console.error(`The event "${id}" ("${type}") is not published, and is no longer retried.`)
  }
}
