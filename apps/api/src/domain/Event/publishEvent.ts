import type { Entity } from "@repo/models/Entity"
import type { EventPublished } from "@repo/models/Event"
import type { Transaction } from "kysely"
import crypto from "node:crypto"
import { PublishEventJob } from "../../jobs/PublishEventJob.ts"
import type { Database } from "../../tools/database/types.ts"
import { queueAdapter } from "../../tools/queueAdapter.ts"

export interface PublishEventInput extends Pick<EventPublished, "type" | "association" | "data"> {
  transaction: Transaction<Database>

  /** The request of another service that caused the event, `null` for the administration app. */
  requestId: Entity["id"] | null
  occurredAt: Date
}

/**
 * The event is published only if the transaction commits.
 */
export const publishEvent = async (input: PublishEventInput): Promise<void> => {
  const { transaction, type, association, data, requestId, occurredAt } = input
  await PublishEventJob.dispatch({
    id: crypto.randomUUIDv7(),
    type,
    version: 1,
    source: "admin",
    association,
    occurredAt: occurredAt.toISOString(),
    correlationId: requestId ?? undefined,
    data,
  }).with(queueAdapter(transaction))
}
