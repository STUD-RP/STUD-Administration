import type { LogDataFieldValue, LogDataTable } from "@repo/models/LogData"
import type { LogDataEntityConfig, LogDataFieldConfig } from "./_types.ts"
import { ASSOCIATION_LOG_DATA_CONFIG } from "./Association.tsx"
import { TICKET_LOG_DATA_CONFIG } from "./Ticket.tsx"
import { USER_LOG_DATA_CONFIG } from "./User.tsx"

export const LOG_DATA_REGISTRY: { [Table in LogDataTable]: LogDataEntityConfig<Table> } = {
  Association: ASSOCIATION_LOG_DATA_CONFIG,
  User: USER_LOG_DATA_CONFIG,
  Ticket: TICKET_LOG_DATA_CONFIG,
}

export const getLogDataFieldConfig = (
  fieldValue: LogDataFieldValue,
): LogDataFieldConfig<unknown> => {
  const { table, field } = fieldValue

  const fieldConfigs = LOG_DATA_REGISTRY[table].fields as Record<string, unknown>
  return fieldConfigs[field] as LogDataFieldConfig<unknown>
}
