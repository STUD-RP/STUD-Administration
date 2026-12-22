import type { LogAction } from "@repo/models/LogData"
import type { LucideIcon } from "lucide-react"
import { Pencil, Plus } from "lucide-react"
import { useTranslations } from "use-intl"
import type { BadgeVariant } from "../../Design/Badge/Badge.tsx"
import { Badge } from "../../Design/Badge/Badge.tsx"

const LOG_ACTION_BADGES = {
  create: { variant: "success", Icon: Plus },
  update: { variant: "info", Icon: Pencil },
} as const satisfies Record<LogAction, { variant: BadgeVariant; Icon: LucideIcon }>

export interface LogDataActionBadgeProps {
  action: LogAction
}
export const LogDataActionBadge: React.FC<LogDataActionBadgeProps> = (props) => {
  const { action } = props
  const t = useTranslations()

  const { variant, Icon } = LOG_ACTION_BADGES[action]

  return (
    <Badge variant={variant} leftIcon={<Icon size={13} />}>
      {t(`LogData.action.values.${action}`)}
    </Badge>
  )
}
