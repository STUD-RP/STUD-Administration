import type { LogDataTable } from "@repo/models/LogData"
import { useTranslations } from "use-intl"
import { Badge } from "../../Design/Badge/Badge.tsx"
import { LOG_DATA_REGISTRY } from "./registry/_registry.ts"

export interface LogDataTableBadgeProps {
  table: LogDataTable
}
export const LogDataTableBadge: React.FC<LogDataTableBadgeProps> = (props) => {
  const { table } = props
  const t = useTranslations()

  const { labelKey, Icon } = LOG_DATA_REGISTRY[table]

  return <Badge leftIcon={<Icon size={13} />}>{t(labelKey)}</Badge>
}
