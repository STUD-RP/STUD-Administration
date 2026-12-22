import { calculatePaginationOffset, SORT_BY_TIE_BREAKER } from "@repo/models/Entity"
import { getLogDataScope } from "@repo/models/LogData"
import { expressionBuilder } from "kysely"
import { jsonObjectFrom } from "kysely/helpers/postgres"
import { getUserDayRangeCondition } from "../../../domain/AuthUser/getUserDayRangeCondition.ts"
import { authenticatedProcedure } from "../../../oRPC.ts"
import { database, searchStringExpression } from "../../../tools/database/database.ts"
import {
  getFilterCondition,
  getFiltersCondition,
  getOrderByDirection,
} from "../../../tools/database/search.ts"
import type { Database } from "../../../tools/database/types.ts"
import { getReadableLogDataCondition } from "../getReadableLogDataCondition.ts"

export const logDataSearchRouter = authenticatedProcedure.logData.search.handler(
  async ({ input, context }) => {
    const {
      query,
      page,
      perPage,
      sortBy,
      sortDirection,
      groupBy,
      table,
      action,
      field,
      modifiedBy,
      modifiedAtFrom,
      modifiedAtTo,
    } = input.query
    const scope = getLogDataScope(input.query)

    const expression = expressionBuilder<Database, "LogData">()
    const readableCondition = await getReadableLogDataCondition({
      expression,
      auth: context.auth,
      scope,
    })

    const entityNameExpression = expression
      .case("LogData.table")
      .when("Association")
      .then(
        expression
          .selectFrom("Association")
          .select("Association.name")
          .whereRef("Association.id", "=", "LogData.entityId"),
      )
      .when("User")
      .then(
        expression
          .selectFrom("User")
          .select("User.displayName")
          .whereRef("User.id", "=", "LogData.entityId"),
      )
      .when("Ticket")
      .then(
        expression
          .selectFrom("Ticket")
          .select("Ticket.subject")
          .whereRef("Ticket.id", "=", "LogData.entityId"),
      )
      .end()

    let dataQuery = database
      .selectFrom("LogData")
      .select([
        "LogData.id",
        "LogData.table",
        "LogData.entityId",
        entityNameExpression.as("entityName"),
        "LogData.action",
        "LogData.field",
        "LogData.oldValue",
        "LogData.newValue",
        "LogData.modifiedAt",
        jsonObjectFrom(
          expression
            .selectFrom("User")
            .select(["User.id", "User.displayName"])
            .whereRef("User.id", "=", "LogData.modifiedBy"),
        ).as("modifiedBy"),
      ])
      .where(readableCondition)
      .limit(perPage)
      .offset(calculatePaginationOffset({ page, perPage }))

    const orderByDirection = getOrderByDirection(sortDirection)
    if (groupBy != null && groupBy !== sortBy) {
      dataQuery = dataQuery.orderBy(`LogData.${groupBy}`, orderByDirection)
    }
    dataQuery = dataQuery
      .orderBy(`LogData.${sortBy}`, orderByDirection)
      .orderBy(`LogData.${SORT_BY_TIE_BREAKER}`, "desc")

    let countQuery = database
      .selectFrom("LogData")
      .select(expression.fn.countAll<number>().as("totalItems"))
      .where(readableCondition)

    const filtersCondition = getFiltersCondition({
      expression,
      conditions: [
        getFilterCondition({ expression, column: "LogData.table", values: table }),
        getFilterCondition({ expression, column: "LogData.action", values: action }),
        getFilterCondition({ expression, column: "LogData.field", values: field }),
        getFilterCondition({ expression, column: "LogData.modifiedBy", values: modifiedBy }),
        await getUserDayRangeCondition({
          userId: context.auth.userId,
          expression,
          column: "LogData.modifiedAt",
          from: modifiedAtFrom,
          to: modifiedAtTo,
        }),
        query == null
          ? null
          : expression.or([
              searchStringExpression<"LogData">({
                query,
                column: expression.cast<string>("LogData.oldValue", "text"),
              }),
              searchStringExpression<"LogData">({
                query,
                column: expression.cast<string>("LogData.newValue", "text"),
              }),
              ...(scope == null
                ? [searchStringExpression<"LogData">({ query, column: entityNameExpression })]
                : []),
            ]),
      ],
    })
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
