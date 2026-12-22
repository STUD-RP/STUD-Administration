import type { TicketPriority } from "@repo/models/Ticket"
import type { LucideIcon } from "lucide-react"
import { ArrowDown, ArrowUp, Minus } from "lucide-react"
import { useTranslations } from "use-intl"
import type { BadgeVariant } from "../../../../Design/Badge/Badge.tsx"
import { Badge } from "../../../../Design/Badge/Badge.tsx"

const TICKET_PRIORITY_BADGES = {
  low: { variant: "neutral", Icon: ArrowDown },
  normal: { variant: "neutral", Icon: Minus },
  high: { variant: "danger", Icon: ArrowUp },
} as const satisfies Record<TicketPriority, { variant: BadgeVariant; Icon: LucideIcon }>

export interface TicketPriorityBadgeProps {
  priority: TicketPriority
}
export const TicketPriorityBadge: React.FC<TicketPriorityBadgeProps> = (props) => {
  const { priority } = props
  const t = useTranslations()

  const { variant, Icon } = TICKET_PRIORITY_BADGES[priority]

  return (
    <Badge variant={variant} leftIcon={<Icon size={13} />}>
      {t(`Ticket.priority.values.${priority}`)}
    </Badge>
  )
}
