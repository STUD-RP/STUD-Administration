import type { EventReceived } from "@repo/models/Event"
import type { Transaction } from "kysely"
import type { Database } from "../../tools/database/types.ts"

export interface HandleEventInput {
  transaction: Transaction<Database>
  event: EventReceived
}

/**
 * What each received event changes here. An event without a handler changes nothing.
 */
export const EVENT_HANDLERS: Partial<
  Record<EventReceived["type"], (input: HandleEventInput) => Promise<void>>
> = {}
