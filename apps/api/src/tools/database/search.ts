import type { SortDirection } from "@repo/models/Entity"
import type { Timezone } from "@repo/models/I18n"
import type { CalendarDay } from "@repo/utils/date"
import { getCalendarDayStartDate, getNextCalendarDayStartDate } from "@repo/utils/date"
import type {
  Expression,
  ExpressionBuilder,
  OrderByModifiersCallbackExpression,
  ReferenceExpression,
  SqlBool,
} from "kysely"
import type { Database, DatabaseTable } from "./types.ts"

export const getOrderByDirection = (
  sortDirection: SortDirection,
): OrderByModifiersCallbackExpression => {
  return (builder) => {
    const ordered = sortDirection === "desc" ? builder.desc() : builder.asc()
    return ordered.nullsLast()
  }
}

/**
 * What a search can be ordered by: a column of the table, qualified so an ambiguous name stays unambiguous once the query joins another table, or an expression computing a value the table does not store, such as the names of related rows.
 */
export type SearchOrderBy<Table extends DatabaseTable> = ReferenceExpression<Database, Table>

interface FilterConditionInput<Table extends DatabaseTable, Value> {
  expression: ExpressionBuilder<Database, Table>
  column: ReferenceExpression<Database, Table>
  values: readonly Value[] | null | undefined
}

/**
 * Matches a column against the values of a multi-valued filter, several values for one field matching any of them.
 *
 * An omitted or empty filter yields no condition at all rather than a condition matching nothing, so a search left unfiltered returns everything.
 */
export const getFilterCondition = <Table extends DatabaseTable, Value>(
  input: FilterConditionInput<Table, Value>,
): Expression<SqlBool> | null => {
  const { expression, column, values } = input
  if (values == null || values.length <= 0) {
    return null
  }
  return expression(column, "in", values)
}

/**
 * Combines the conditions of every filter of a search, distinct fields narrowing the results together, and yields nothing when no filter applies.
 */
export const getFiltersCondition = <Table extends DatabaseTable>(input: {
  expression: ExpressionBuilder<Database, Table>
  conditions: Array<Expression<SqlBool> | null>
}): Expression<SqlBool> | null => {
  const { expression, conditions } = input

  const appliedConditions = conditions.filter((condition) => {
    return condition != null
  })
  if (appliedConditions.length <= 0) {
    return null
  }
  return expression.and(appliedConditions)
}

export interface DayRangeConditionInput<Table extends DatabaseTable> {
  expression: ExpressionBuilder<Database, Table>
  column: ReferenceExpression<Database, Table>
  from: CalendarDay | null
  to: CalendarDay | null
  timezone: Timezone
}

/**
 * Matches a timestamp column against whole days read in the timezone: from the first instant of the first day, up to but excluding the first instant of the day after the last day. A `null` side stays open.
 */
export const getDayRangeCondition = <Table extends DatabaseTable>(
  input: DayRangeConditionInput<Table>,
): Expression<SqlBool> | null => {
  const { expression, column, from, to, timezone } = input
  return getFiltersCondition({
    expression,
    conditions: [
      from == null
        ? null
        : expression(column, ">=", getCalendarDayStartDate({ calendarDay: from, timezone })),
      to == null
        ? null
        : expression(column, "<", getNextCalendarDayStartDate({ calendarDay: to, timezone })),
    ],
  })
}
