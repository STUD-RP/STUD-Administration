import { ORPCError } from "@orpc/server"
import type { Association } from "@repo/models/Association"
import type { Ticket } from "@repo/models/Ticket"
import type { TicketV1 } from "@repo/models/TicketV1"
import { getTicketV1 } from "@repo/models/TicketV1"
import { getTicketsWithMessagesQuery } from "../../domain/Ticket/getTicketsWithMessagesQuery.ts"
import { database } from "../../tools/database/database.ts"

export interface GetTicketByIdInput {
  ticketId: Ticket["id"]
  associationSlug: Association["slug"]
}

export const getTicketById = async (input: GetTicketByIdInput): Promise<TicketV1> => {
  const { ticketId, associationSlug } = input
  const ticket = await getTicketsWithMessagesQuery(database)
    .where("Ticket.id", "=", ticketId)
    .where("Association.slug", "=", associationSlug)
    .executeTakeFirst()
  if (ticket == null) {
    throw new ORPCError("NOT_FOUND", { message: `Ticket "${ticketId}" does not exist.` })
  }
  return getTicketV1(ticket)
}
