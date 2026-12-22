import type { TicketGetOutputZodObject } from "@repo/models/Ticket"
import type { Kysely, SelectQueryBuilder } from "kysely"
import { jsonArrayFrom } from "kysely/helpers/postgres"
import type * as z from "zod"
import type { Database } from "../../tools/database/types.ts"
import { getTicketAuthorExpression } from "./getTicketAuthorExpression.ts"
import { getTicketsQuery } from "./getTicketsQuery.ts"

export const getTicketsWithMessagesQuery = (
  database: Kysely<Database>,
): SelectQueryBuilder<
  Database,
  "Ticket" | "Association",
  z.input<typeof TicketGetOutputZodObject>
> => {
  return getTicketsQuery(database).select((expression) => {
    return jsonArrayFrom(
      expression
        .selectFrom("TicketMessage")
        .select([
          "TicketMessage.id",
          getTicketAuthorExpression("TicketMessage").as("author"),
          "TicketMessage.body",
          "TicketMessage.sentAt",
        ])
        .whereRef("TicketMessage.ticketId", "=", "Ticket.id")
        .orderBy("TicketMessage.sentAt", "asc")
        .orderBy("TicketMessage.id", "asc"),
    ).as("messages")
  })
}
