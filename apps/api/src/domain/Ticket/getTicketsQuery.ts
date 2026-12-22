import type { Ticket } from "@repo/models/Ticket"
import type { AliasableExpression, Kysely, SelectQueryBuilder } from "kysely"
import { expressionBuilder } from "kysely"
import { jsonBuildObject } from "kysely/helpers/postgres"
import type { Database } from "../../tools/database/types.ts"
import { getTicketAuthorExpression } from "./getTicketAuthorExpression.ts"

/** A ticket has a message from its creation, so it always has a last one. */
export const getTicketLastMessageAtExpression = (): AliasableExpression<Date> => {
  return expressionBuilder<Database, "Ticket">()
    .selectFrom("TicketMessage")
    .select((expression) => {
      return expression.fn.max("TicketMessage.sentAt").as("lastMessageAt")
    })
    .whereRef("TicketMessage.ticketId", "=", "Ticket.id")
    .$asScalar()
    .$notNull()
}

/**
 * Joined with the association, so a condition on it narrows the tickets.
 */
export const getTicketsQuery = (
  database: Kysely<Database>,
): SelectQueryBuilder<Database, "Ticket" | "Association", Ticket> => {
  return database
    .selectFrom("Ticket")
    .innerJoin("Association", "Association.id", "Ticket.associationId")
    .select((expression) => {
      return [
        "Ticket.id",
        jsonBuildObject({
          id: expression.ref("Association.id"),
          name: expression.ref("Association.name"),
        }).as("association"),
        "Ticket.subject",
        "Ticket.category",
        "Ticket.priority",
        "Ticket.status",
        getTicketAuthorExpression("Ticket").as("author"),
        "Ticket.createdAt",
        getTicketLastMessageAtExpression().as("lastMessageAt"),
      ]
    })
}
