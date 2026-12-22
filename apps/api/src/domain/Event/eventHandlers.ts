import type { EventReceivedOfType, EventReceivedType } from "@repo/models/Event"
import type { Transaction } from "kysely"
import type { Database } from "../../tools/database/types.ts"
import { handleAccountingEntryCreated } from "../AccountingEntry/handleAccountingEntryCreated.ts"
import { handlePaymentRefunded } from "../Payment/handlePaymentRefunded.ts"
import { handlePaymentSucceeded } from "../Payment/handlePaymentSucceeded.ts"

export interface HandleEventInput<Type extends EventReceivedType = EventReceivedType> {
  transaction: Transaction<Database>
  event: EventReceivedOfType<Type>
}

/**
 * What each received event changes here. An event without a handler changes nothing.
 */
export const EVENT_HANDLERS: {
  [Type in EventReceivedType]?: (input: HandleEventInput<Type>) => Promise<void>
} = {
  "payment.succeeded": handlePaymentSucceeded,
  "payment.refunded": handlePaymentRefunded,
  "accounting.entry.created": handleAccountingEntryCreated,
}

export const handleEvent = async <Type extends EventReceivedType>(
  type: Type,
  input: HandleEventInput<Type>,
): Promise<void> => {
  await EVENT_HANDLERS[type]?.(input)
}
