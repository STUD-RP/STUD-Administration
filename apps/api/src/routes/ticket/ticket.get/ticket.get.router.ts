import { ORPCError } from "@orpc/server"
import { expressionBuilder } from "kysely"
import { getManagedAssociationsCondition } from "../../../domain/Association/getManagedAssociationsCondition.ts"
import { getTicketsWithMessagesQuery } from "../../../domain/Ticket/getTicketsWithMessagesQuery.ts"
import { authenticatedProcedure } from "../../../oRPC.ts"
import { database } from "../../../tools/database/database.ts"
import type { Database } from "../../../tools/database/types.ts"

export const ticketGetRouter = authenticatedProcedure.ticket.get.handler(
  async ({ input, context }) => {
    const { id } = input.params

    let ticketQuery = getTicketsWithMessagesQuery(database).where("Ticket.id", "=", id)
    const managedAssociationsCondition = getManagedAssociationsCondition({
      expression: expressionBuilder<Database, "Association">(),
      auth: context.auth,
    })
    if (managedAssociationsCondition != null) {
      ticketQuery = ticketQuery.where(managedAssociationsCondition)
    }

    const ticket = await ticketQuery.executeTakeFirst()
    if (ticket == null) {
      throw new ORPCError("NOT_FOUND", { message: `Ticket "${id}" does not exist.` })
    }
    return ticket
  },
)
