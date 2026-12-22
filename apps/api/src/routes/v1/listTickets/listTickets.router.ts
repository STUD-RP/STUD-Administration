import { getPaginationV1 } from "@repo/models/AssociationV1"
import { calculatePaginationOffset, SORT_BY_TIE_BREAKER } from "@repo/models/Entity"
import { getTicketV1, TICKET_STATUS_BY_STATUS_V1 } from "@repo/models/TicketV1"
import { getTicketsWithMessagesQuery } from "../../../domain/Ticket/getTicketsWithMessagesQuery.ts"
import { database } from "../../../tools/database/database.ts"
import { getAssociationBySlug } from "../getAssociationBySlug.ts"
import { requireAccess, v1Procedure } from "../procedures.ts"

export const listTicketsRouter = v1Procedure
  .use(requireAccess("BUREAU", "STUDRP_ADMIN"))
  .listTickets.handler(async ({ input }) => {
    const { page, pageSize, status } = input.query
    const { id: associationId } = await getAssociationBySlug(input.params.association)

    let dataQuery = getTicketsWithMessagesQuery(database)
      .where("Ticket.associationId", "=", associationId)
      .orderBy("Ticket.createdAt", "desc")
      .orderBy(`Ticket.${SORT_BY_TIE_BREAKER}`, "desc")
      .limit(pageSize)
      .offset(calculatePaginationOffset({ page, perPage: pageSize }))
    let countQuery = database
      .selectFrom("Ticket")
      .select((expression) => {
        return expression.fn.countAll<number>().as("totalItems")
      })
      .where("Ticket.associationId", "=", associationId)
    if (status != null) {
      const statusFilter = TICKET_STATUS_BY_STATUS_V1[status]
      dataQuery = dataQuery.where("Ticket.status", "=", statusFilter)
      countQuery = countQuery.where("Ticket.status", "=", statusFilter)
    }

    const [tickets, { totalItems }] = await Promise.all([
      dataQuery.execute(),
      countQuery.executeTakeFirstOrThrow(),
    ])

    return {
      data: tickets.map((ticket) => {
        return getTicketV1(ticket)
      }),
      pagination: getPaginationV1({ page, pageSize, totalItems }),
    }
  })
