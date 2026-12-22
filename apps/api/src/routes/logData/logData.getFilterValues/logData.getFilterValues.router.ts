import { getLogDataScope } from "@repo/models/LogData"
import { deduplicate } from "@repo/utils/array"
import { expressionBuilder } from "kysely"
import { authenticatedProcedure } from "../../../oRPC.ts"
import { database } from "../../../tools/database/database.ts"
import type { Database } from "../../../tools/database/types.ts"
import { getReadableLogDataCondition } from "../getReadableLogDataCondition.ts"

export const logDataGetFilterValuesRouter = authenticatedProcedure.logData.getFilterValues.handler(
  async ({ input, context }) => {
    const readableCondition = await getReadableLogDataCondition({
      expression: expressionBuilder<Database, "LogData">(),
      auth: context.auth,
      scope: getLogDataScope(input.query),
    })

    const [fieldRows, modifiedBy] = await Promise.all([
      database
        .selectFrom("LogData")
        .select(["LogData.table", "LogData.field"])
        .distinct()
        .where(readableCondition)
        .orderBy("LogData.table", "asc")
        .orderBy("LogData.field", "asc")
        .execute(),
      database
        .selectFrom("User")
        .select(["User.id", "User.displayName"])
        .where("User.id", "in", (expression) => {
          return expression
            .selectFrom("LogData")
            .select("LogData.modifiedBy")
            .where(readableCondition)
            .where("LogData.modifiedBy", "is not", null)
            .$narrowType<{ modifiedBy: string }>()
        })
        .orderBy("User.displayName", "asc")
        .orderBy("User.id", "asc")
        .execute(),
    ])

    const tables = deduplicate(
      fieldRows.map((row) => {
        return row.table
      }),
    )
    const fields = fieldRows.flatMap(({ table, field }) => {
      return field == null ? [] : [{ table, field }]
    })
    return { tables, fields, modifiedBy }
  },
)
