import { exponentialBackoff, Job } from "@boringnode/queue"
import type { JobOptions } from "@boringnode/queue/types"
import type { EventReceived } from "@repo/models/Event"
import { EVENT_HANDLERS } from "../domain/Event/eventHandlers.ts"
import { database } from "../tools/database/database.ts"

export class HandleEventJob extends Job<EventReceived> {
  /**
   * The data of an event may identify a student, so it only lives here, and until the job ends.
   */
  public static override options = {
    name: "HandleEventJob",
    maxRetries: 10,
    retry: { backoff: exponentialBackoff({ baseDelay: "10s", maxDelay: "1h" }) },
    removeOnComplete: true,
    removeOnFail: true,
  } satisfies JobOptions

  public async execute(): Promise<void> {
    const event = this.payload
    await database.transaction().execute(async (transaction) => {
      const eventToHandle = await transaction
        .updateTable("EventReceived")
        .set({ handledAt: new Date() })
        .where("EventReceived.id", "=", event.id)
        .where("EventReceived.handledAt", "is", null)
        .returning("EventReceived.id")
        .executeTakeFirst()
      if (eventToHandle != null) {
        await EVENT_HANDLERS[event.type]?.({ transaction, event })
      }
    })
  }

  /**
   * Forgets the event, so it is no duplicate when the gateway delivers it again.
   */
  public override async failed(error: Error): Promise<void> {
    const { id, type } = this.payload
    console.error(`The event "${id}" ("${type}") is not handled, and is to be redelivered:`, error)
    await database
      .deleteFrom("EventReceived")
      .where("EventReceived.id", "=", id)
      .where("EventReceived.handledAt", "is", null)
      .executeTakeFirst()
  }
}
