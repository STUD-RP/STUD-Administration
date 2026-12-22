import type { TicketStatus } from "@repo/models/Ticket"
import { LifeBuoy } from "lucide-react"
import { TicketStatusBadge } from "../../Ticket/TicketStatusBadge/TicketStatusBadge.tsx"
import type { LogDataDisplayProps, LogDataEntityConfig } from "./_types.ts"

const StatusDisplay: React.FC<LogDataDisplayProps<TicketStatus>> = (props) => {
  const { value } = props

  return <TicketStatusBadge status={value} />
}

export const TICKET_LOG_DATA_CONFIG: LogDataEntityConfig<"Ticket"> = {
  labelKey: "Ticket.label",
  Icon: LifeBuoy,
  getLinkProps: (ticketId) => {
    return { to: "/user/tickets/$ticketId", params: { ticketId } }
  },
  fields: {
    status: { labelKey: "Ticket.status.label", Display: StatusDisplay },
  },
}
