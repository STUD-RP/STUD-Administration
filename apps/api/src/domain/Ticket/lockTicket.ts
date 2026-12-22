import { ORPCError } from "@orpc/server"
import type { Association } from "@repo/models/Association"
import type { Ticket } from "@repo/models/Ticket"
import type { Expression, SqlBool, Transaction } from "kysely"
import type { Database } from "../../tools/database/types.ts"

export interface LockTicketInput {
  transaction: Transaction<Database>
  ticketId: Ticket["id"]

  /** The ticket of an association that does not meet it answers as if it did not exist. `null` narrows nothing. */
  associationCondition: Expression<SqlBool> | null
}

export interface LockTicketOutput extends Pick<Ticket, "id" | "status"> {
  associationSlug: Association["slug"]

  /** `null` when the other services do not know the association yet. */
  associationPublishedAt: Date | null
}

/**
 * The writes of a ticket follow each other, so each one publishes the status and the last message the previous one left.
 */
export const lockTicket = async (input: LockTicketInput): Promise<LockTicketOutput> => {
  const { transaction, ticketId, associationCondition } = input
  let ticketQuery = transaction
    .selectFrom("Ticket")
    .innerJoin("Association", "Association.id", "Ticket.associationId")
    .select([
      "Ticket.id",
      "Ticket.status",
      "Association.slug as associationSlug",
      "Association.publishedAt as associationPublishedAt",
    ])
    .where("Ticket.id", "=", ticketId)
    .forNoKeyUpdate("Ticket")
  if (associationCondition != null) {
    ticketQuery = ticketQuery.where(associationCondition)
  }
  const ticket = await ticketQuery.executeTakeFirst()
  if (ticket == null) {
    throw new ORPCError("NOT_FOUND", { message: `Ticket "${ticketId}" does not exist.` })
  }
  return ticket
}
