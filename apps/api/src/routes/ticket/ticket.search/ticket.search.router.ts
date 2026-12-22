import { calculatePaginationOffset, SORT_BY_TIE_BREAKER } from "@repo/models/Entity"
import type { TicketSortableField } from "@repo/models/Ticket"
import { expressionBuilder } from "kysely"
import { getManagedAssociationsCondition } from "../../../domain/Association/getManagedAssociationsCondition.ts"
import {
  getTicketLastMessageAtExpression,
  getTicketsQuery,
} from "../../../domain/Ticket/getTicketsQuery.ts"
import { authenticatedProcedure } from "../../../oRPC.ts"
import { database, searchStringExpression } from "../../../tools/database/database.ts"
import type { SearchOrderBy } from "../../../tools/database/search.ts"
import {
  getFilterCondition,
  getFiltersCondition,
  getOrderByDirection,
} from "../../../tools/database/search.ts"
import type { Database } from "../../../tools/database/types.ts"

const getOrderByField = (field: TicketSortableField): SearchOrderBy<"Ticket" | "Association"> => {
  if (field === "association") {
    return "Association.name"
  }
  if (field === "lastMessageAt") {
    return getTicketLastMessageAtExpression()
  }
  return `Ticket.${field}`
}

export const ticketSearchRouter = authenticatedProcedure.ticket.search.handler(
  async ({ input, context }) => {
    const {
      query,
      page,
      perPage,
      sortBy,
      sortDirection,
      groupBy,
      status,
      category,
      priority,
      associationIds,
    } = input.query
    const expression = expressionBuilder<Database, "Ticket" | "Association">()

    const filtersCondition = getFiltersCondition({
      expression,
      conditions: [
        getManagedAssociationsCondition({
          expression: expressionBuilder<Database, "Association">(),
          auth: context.auth,
        }),
        getFilterCondition({ expression, column: "Ticket.status", values: status }),
        getFilterCondition({ expression, column: "Ticket.category", values: category }),
        getFilterCondition({ expression, column: "Ticket.priority", values: priority }),
        getFilterCondition({ expression, column: "Ticket.associationId", values: associationIds }),
        query == null
          ? null
          : expression.or([
              searchStringExpression<"Ticket">({ query, column: "Ticket.subject" }),
              searchStringExpression<"Association">({ query, column: "Association.name" }),
            ]),
      ],
    })

    let dataQuery = getTicketsQuery(database)
      .limit(perPage)
      .offset(calculatePaginationOffset({ page, perPage }))

    const orderByDirection = getOrderByDirection(sortDirection)
    if (groupBy != null && groupBy !== sortBy) {
      dataQuery = dataQuery.orderBy(getOrderByField(groupBy), orderByDirection)
    }
    dataQuery = dataQuery
      .orderBy(getOrderByField(sortBy), orderByDirection)
      .orderBy(`Ticket.${SORT_BY_TIE_BREAKER}`, "desc")

    let countQuery = database
      .selectFrom("Ticket")
      .innerJoin("Association", "Association.id", "Ticket.associationId")
      .select(expression.fn.countAll<number>().as("totalItems"))

    if (filtersCondition != null) {
      dataQuery = dataQuery.where(filtersCondition)
      countQuery = countQuery.where(filtersCondition)
    }

    const [items, { totalItems }] = await Promise.all([
      dataQuery.execute(),
      countQuery.executeTakeFirstOrThrow(),
    ])

    return { items, totalItems, perPage }
  },
)
