import type { LogDataFields, LogDataScope, LogDataTable } from "@repo/models/LogData"
import type { LinkProps } from "@tanstack/react-router"
import type { LucideIcon } from "lucide-react"
import type { MessageKeys, Messages, NestedKeyOf } from "use-intl"

type LogDataLabelKey = MessageKeys<Messages, NestedKeyOf<Messages>>

export interface LogDataDisplayProps<Value> {
  value: Value
}

export interface LogDataFieldConfig<Value> {
  labelKey: LogDataLabelKey

  /** Never rendered for a `null` value, whose cell stays empty. */
  Display: React.FC<LogDataDisplayProps<Value>>
}

export interface LogDataEntityConfig<Table extends LogDataTable> {
  labelKey: LogDataLabelKey
  Icon: LucideIcon
  getLinkProps: (entityId: LogDataScope["entityId"]) => Pick<LinkProps, "to" | "params">

  fields: {
    [Field in keyof LogDataFields[Table]]: LogDataFieldConfig<
      NonNullable<LogDataFields[Table][Field]>
    >
  }
}
