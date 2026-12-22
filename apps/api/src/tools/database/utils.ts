import type { ExpressionWrapper, ReferenceExpression, SqlBool } from "kysely"
import { expressionBuilder } from "kysely"
import type { Database, DatabaseTable } from "./types.ts"

interface SearchStringExpressionInput<Table extends DatabaseTable> {
  column: ReferenceExpression<Database, Table>
  query: string
}

const LIKE_PATTERN_SPECIAL_CHARACTERS_REGEX = /[\\%_]/gu

const getLikeContainsPattern = (query: string): string => {
  return `%${query.replace(LIKE_PATTERN_SPECIAL_CHARACTERS_REGEX, "\\$&")}%`
}

/**
 * Matches a column against a search query, ignoring case and accents.
 *
 * @see https://www.postgresql.org/docs/current/unaccent.html
 */
export const searchStringExpression = <Table extends DatabaseTable>(
  input: SearchStringExpressionInput<Table>,
): ExpressionWrapper<Database, Table, SqlBool> => {
  const { column, query } = input
  const expression = expressionBuilder<Database, Table>()

  return expression(
    expression.fn("unaccent", [column]),
    "ilike",
    expression.fn("unaccent", [expression.val(getLikeContainsPattern(query))]),
  )
}
