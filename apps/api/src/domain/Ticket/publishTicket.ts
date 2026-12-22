import type { Entity } from "@repo/models/Entity"
import type { TicketMessage } from "@repo/models/Ticket"
import { getTicketEventData } from "@repo/models/TicketV1"
import type { Transaction } from "kysely"
import type { Database } from "../../tools/database/types.ts"
import { publishEvent } from "../Event/publishEvent.ts"
import type { LockTicketOutput } from "./lockTicket.ts"

export interface PublishTicketInput {
  transaction: Transaction<Database>

  /** As the transaction leaves it. */
  ticket: LockTicketOutput
  lastMessage: Pick<TicketMessage, "body">

  /** The request of another service, `null` for the administration app. */
  requestId: Entity["id"] | null
  now: Date
}

/**
 * Publishes nothing while the other services do not know the association, as nobody there can follow its tickets yet.
 */
export const publishTicket = async (input: PublishTicketInput): Promise<void> => {
  const { transaction, ticket, lastMessage, requestId, now } = input
  const { id, status, associationSlug, associationPublishedAt } = ticket
  if (associationPublishedAt == null) {
    return
  }
  await publishEvent({
    transaction,
    type: "ticket.updated",
    association: associationSlug,
    data: getTicketEventData({ id, status, lastMessage }),
    requestId,
    occurredAt: now,
  })
}
