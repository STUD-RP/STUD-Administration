import type { Entity } from "@repo/models/Entity"
import type { EventPublished, EventPublishedContent } from "@repo/models/Event"
import type { Transaction } from "kysely"
import crypto from "node:crypto"
import { PublishEventJob } from "../../jobs/PublishEventJob.ts"
import type { Database } from "../../tools/database/types.ts"
import { queueAdapter } from "../../tools/queueAdapter.ts"

export type PublishEventInput = EventPublishedContent & {
  association: EventPublished["association"]
  transaction: Transaction<Database>

  /** The request of another service that caused the event, `null` for the administration app. */
  requestId: Entity["id"] | null
  occurredAt: Date
}

/**
 * The event is published only if the transaction commits.
 */
export const publishEvent = async (input: PublishEventInput): Promise<void> => {
  const { transaction, association, requestId, occurredAt, ...content } = input
  await PublishEventJob.dispatch({
    id: crypto.randomUUIDv7(),
    version: 1,
    source: "admin",
    association,
    occurredAt: occurredAt.toISOString(),
    correlationId: requestId ?? undefined,
    ...content,
  }).with(queueAdapter(transaction))
}
