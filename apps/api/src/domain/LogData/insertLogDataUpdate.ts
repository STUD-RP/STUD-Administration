import type { User } from "@repo/models/AuthUser"
import type { LogDataFields, LogDataScope, LogDataTable } from "@repo/models/LogData"
import { LOG_DATA_MASKS } from "@repo/models/LogData"
import type { Expression, Transaction } from "kysely"
import { expressionBuilder } from "kysely"
import type { JsonValue } from "../../tools/database/codegen.ts"
import type { Database } from "../../tools/database/types.ts"

/**
 * The value goes through `text`: a string sent straight as `jsonb` is not encoded as a JSON string.
 */
export const getJsonExpression = (serializedValue: string | null): Expression<JsonValue> | null => {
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
  modifiedBy: User["id"] | null
}

/**
 * Records one row per field of `newData` whose value differs from `oldData`. The values are compared before they are masked, so a change the mask hides is recorded too.
 */
export const insertLogDataUpdate = async <Table extends LogDataTable>(
  input: InsertLogDataUpdateInput<Table>,
): Promise<void> => {
  const { transaction, table, entities, modifiedBy } = input

  const masks: Partial<Record<string, (value: any) => string>> = LOG_DATA_MASKS[table]
  const getRecordedValue = (field: string, value: unknown): string | null => {
    const mask = masks[field]
    return serializeValue(value == null || mask == null ? value : mask(value))
  }

  const logData = entities.flatMap(({ entityId, oldData, newData }) => {
    const oldValues: Record<string, unknown> = oldData
    return Object.entries(newData).flatMap(([field, value]) => {
      const oldValue = oldValues[field]
      if (serializeValue(oldValue) === serializeValue(value)) {
        return []
      }
      return [
        {
          table,
          entityId,
          action: "update" as const,
          field,
          oldValue: getJsonExpression(getRecordedValue(field, oldValue)),
          newValue: getJsonExpression(getRecordedValue(field, value)),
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
