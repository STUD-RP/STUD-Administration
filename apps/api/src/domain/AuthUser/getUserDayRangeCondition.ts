import type { User } from "@repo/models/AuthUser"
import type { Expression, SqlBool } from "kysely"
import { database } from "../../tools/database/database.ts"
import type { DayRangeConditionInput } from "../../tools/database/search.ts"
import { getDayRangeCondition } from "../../tools/database/search.ts"
import type { DatabaseTable } from "../../tools/database/types.ts"

export interface GetUserDayRangeConditionInput<Table extends DatabaseTable> extends Omit<
  DayRangeConditionInput<Table>,
  "timezone"
> {
  userId: User["id"]
}

/**
 * Matches a timestamp column against whole days read in the timezone of the user.
 */
export const getUserDayRangeCondition = async <Table extends DatabaseTable>(
  input: GetUserDayRangeConditionInput<Table>,
): Promise<Expression<SqlBool> | null> => {
  const { userId, ...dayRange } = input
  if (dayRange.from == null && dayRange.to == null) {
    return null
  }
  const { timezone } = await database
    .selectFrom("User")
    .select("User.timezone")
    .where("User.id", "=", userId)
    .executeTakeFirstOrThrow()
  return getDayRangeCondition({ ...dayRange, timezone })
}
