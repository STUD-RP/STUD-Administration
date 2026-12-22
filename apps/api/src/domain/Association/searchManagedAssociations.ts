import type { Association, AssociationSummary } from "@repo/models/Association"
import type { DataWithPagination, PaginationInput, SearchQuery } from "@repo/models/Entity"
import { calculatePaginationOffset, SORT_BY_TIE_BREAKER } from "@repo/models/Entity"
import { expressionBuilder } from "kysely"
import { database, searchStringExpression } from "../../tools/database/database.ts"
import { getFilterCondition, getFiltersCondition } from "../../tools/database/search.ts"
import type { Database } from "../../tools/database/types.ts"
import type { GetManagedAssociationsConditionInput } from "./getManagedAssociationsCondition.ts"
import { getManagedAssociationsCondition } from "./getManagedAssociationsCondition.ts"

export interface SearchManagedAssociationsInput
  extends PaginationInput, Pick<GetManagedAssociationsConditionInput, "auth"> {
  query: SearchQuery

  /** Only these associations, so the values already chosen in a filter keep their label. */
  values: Array<Association["id"]> | null
}

/**
 * The associations a filter or a form offers.
 */
export const searchManagedAssociations = async (
  input: SearchManagedAssociationsInput,
): Promise<DataWithPagination<AssociationSummary[]>> => {
  const { query, values, page, perPage, auth } = input
  const expression = expressionBuilder<Database, "Association">()

  const filtersCondition = getFiltersCondition({
    expression,
    conditions: [
      getManagedAssociationsCondition({ expression, auth }),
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
}
