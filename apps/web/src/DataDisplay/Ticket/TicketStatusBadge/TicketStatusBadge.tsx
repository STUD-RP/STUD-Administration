import type { TicketStatus } from "@repo/models/Ticket"
import type { LucideIcon } from "lucide-react"
import { CircleCheck, CircleDot, Hourglass, Wrench } from "lucide-react"
import { useTranslations } from "use-intl"
import type { BadgeVariant } from "../../../Design/Badge/Badge.tsx"
import { Badge } from "../../../Design/Badge/Badge.tsx"

const TICKET_STATUS_BADGES = {
  open: { variant: "info", Icon: CircleDot },
  inProgress: { variant: "warning", Icon: Wrench },
  waitingCustomer: { variant: "neutral", Icon: Hourglass },
  resolved: { variant: "success", Icon: CircleCheck },
} as const satisfies Record<TicketStatus, { variant: BadgeVariant; Icon: LucideIcon }>

export interface TicketStatusBadgeProps {
  status: TicketStatus
}
export const TicketStatusBadge: React.FC<TicketStatusBadgeProps> = (props) => {
  const { status } = props
  const t = useTranslations()

  const { variant, Icon } = TICKET_STATUS_BADGES[status]

  return (
    <Badge variant={variant} leftIcon={<Icon size={13} />}>
      {t(`Ticket.status.values.${status}`)}
    </Badge>
  )
}
