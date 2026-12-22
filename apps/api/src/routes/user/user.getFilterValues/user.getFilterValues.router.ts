import { calculatePaginationOffset, SORT_BY_TIE_BREAKER } from "@repo/models/Entity"
import { expressionBuilder } from "kysely"
import { getManagedAssociationsCondition } from "../../../domain/Association/getManagedAssociationsCondition.ts"
import { authenticatedProcedure } from "../../../oRPC.ts"
import { database, searchStringExpression } from "../../../tools/database/database.ts"
import { getFilterCondition, getFiltersCondition } from "../../../tools/database/search.ts"
import type { Database } from "../../../tools/database/types.ts"

export const userGetFilterValuesRouter = authenticatedProcedure.user.getFilterValues.handler(
  async ({ input, context }) => {
    const { query, values, page, perPage } = input.query
    const expression = expressionBuilder<Database, "Association">()

    const filtersCondition = getFiltersCondition({
      expression,
      conditions: [
        getManagedAssociationsCondition({ expression, auth: context.auth }),
        getFilterCondition({ expression, column: "Association.id", values }),
        query == null
          ? null
          : searchStringExpression<"Association">({ query, column: "Association.name" }),
      ],
    })

    let dataQuery = database
      .selectFrom("Association")
      .select(["Association.id", "Association.name"])
      .orderBy("Association.name", "asc")
      .orderBy(`Association.${SORT_BY_TIE_BREAKER}`, "asc")
      .limit(perPage)
      .offset(calculatePaginationOffset({ page, perPage }))

    let countQuery = database
      .selectFrom("Association")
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
