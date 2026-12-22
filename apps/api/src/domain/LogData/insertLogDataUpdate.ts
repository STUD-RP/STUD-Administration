import type { User } from "@repo/models/AuthUser"
import type { LogDataFields, LogDataScope, LogDataTable } from "@repo/models/LogData"
import type { Expression, Transaction } from "kysely"
import { expressionBuilder } from "kysely"
import type { JsonValue } from "../../tools/database/codegen.ts"
import type { Database } from "../../tools/database/types.ts"

/**
 * The value goes through `text`: a string sent straight as `jsonb` is not encoded as a JSON string.
 */
const getJsonExpression = (serializedValue: string | null): Expression<JsonValue> | null => {
  if (serializedValue == null) {
    return null
  }
  const expression = expressionBuilder<Database, "LogData">()
  return expression.cast<JsonValue>(
    expression.cast(expression.val(serializedValue), "text"),
    "jsonb",
  )
}

const serializeValue = (value: unknown): string | null => {
  return value == null ? null : JSON.stringify(value)
}

export interface LogDataEntityUpdated<Table extends LogDataTable> {
  entityId: LogDataScope["entityId"]
  oldData: Partial<LogDataFields[Table]>
  newData: Partial<LogDataFields[Table]>
}

export interface InsertLogDataUpdateInput<Table extends LogDataTable> {
  transaction: Transaction<Database>
  table: Table
  entities: Array<LogDataEntityUpdated<Table>>
  modifiedBy: User["id"]
}

/**
 * Records one row per field of `newData` whose value differs from `oldData`.
 */
export const insertLogDataUpdate = async <Table extends LogDataTable>(
  input: InsertLogDataUpdateInput<Table>,
): Promise<void> => {
  const { transaction, table, entities, modifiedBy } = input

  const logData = entities.flatMap(({ entityId, oldData, newData }) => {
    const oldValues: Record<string, unknown> = oldData
    return Object.entries(newData).flatMap(([field, value]) => {
      const oldValue = serializeValue(oldValues[field])
      const newValue = serializeValue(value)
      if (oldValue === newValue) {
        return []
      }
      return [
        {
          table,
          entityId,
          action: "update" as const,
          field,
          oldValue: getJsonExpression(oldValue),
          newValue: getJsonExpression(newValue),
          modifiedBy,
        },
      ]
    })
  })
  if (logData.length <= 0) {
    return
  }

  await transaction.insertInto("LogData").values(logData).execute()
}
