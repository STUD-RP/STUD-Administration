import type { TicketGetOutput, TicketStatus } from "@repo/models/Ticket"
import { TICKET_STATUSES } from "@repo/models/Ticket"
import { Info } from "lucide-react"
import { useTranslations } from "use-intl"
import { DateDisplay } from "../../../../DataDisplay/DateDisplay/DateDisplay.tsx"
import { TicketStatusBadge } from "../../../../DataDisplay/Ticket/TicketStatusBadge/TicketStatusBadge.tsx"
import { Combobox } from "../../../../Design/Combobox/Combobox.tsx"
import { FormField, FormFieldLabel } from "../../../../Design/Form/FormField.tsx"
import { FormSectionCard } from "../../../../Design/Form/FormSectionCard.tsx"
import { TicketAuthorDisplay } from "./TicketAuthorDisplay.tsx"
import { TicketPriorityBadge } from "./TicketPriorityBadge.tsx"

const STATUS_FIELD_ID = "ticket-status"

interface TicketSummaryRowProps extends React.PropsWithChildren {
  label: string
}
const TicketSummaryRow: React.FC<TicketSummaryRowProps> = (props) => {
  const { label, children } = props

  return (
    <div className="flex flex-col gap-1">
      <dt className="text-content-secondary">{label}</dt>
      <dd className="font-medium wrap-anywhere text-content-primary">{children}</dd>
    </div>
  )
}

export interface TicketSummaryProps {
  ticket: TicketGetOutput
  isStatusEditable: boolean
  isStatusUpdating: boolean
  onStatusChange: (status: TicketStatus) => void
}
export const TicketSummary: React.FC<TicketSummaryProps> = (props) => {
  const { ticket, isStatusEditable, isStatusUpdating, onStatusChange } = props
  const t = useTranslations()

  return (
    <FormSectionCard title={t("Ticket.label")} icon={<Info size={18} />}>
      {isStatusEditable ? (
        <FormField>
          <FormFieldLabel htmlFor={STATUS_FIELD_ID}>{t("Ticket.status.label")}</FormFieldLabel>
          <Combobox
            id={STATUS_FIELD_ID}
            data={TICKET_STATUSES.map((status) => {
              return {
                value: status,
                label: t(`Ticket.status.values.${status}`),
                display: <TicketStatusBadge status={status} />,
              }
            })}
            selectedValue={ticket.status}
            onSelect={(status) => {
              if (status == null) {
                return
              }
              onStatusChange(status)
            }}
            disabled={isStatusUpdating}
          />
        </FormField>
      ) : (
        <></>
      )}

      <dl className="grid grid-cols-2 gap-4 text-sm lg:grid-cols-1">
        {isStatusEditable ? (
          <></>
        ) : (
          <TicketSummaryRow label={t("Ticket.status.label")}>
            <TicketStatusBadge status={ticket.status} />
          </TicketSummaryRow>
        )}
        <TicketSummaryRow label={t("Ticket.priority.label")}>
          <TicketPriorityBadge priority={ticket.priority} />
        </TicketSummaryRow>
        <TicketSummaryRow label={t("Ticket.category.label")}>
          {t(`Ticket.category.values.${ticket.category}`)}
        </TicketSummaryRow>
        <TicketSummaryRow label={t("Ticket.association.label")}>
          {ticket.association.name}
        </TicketSummaryRow>
        <TicketSummaryRow label={t("Ticket.author.label")}>
          <TicketAuthorDisplay author={ticket.author} />
        </TicketSummaryRow>
        <TicketSummaryRow label={t("Ticket.createdAt")}>
          <DateDisplay value={ticket.createdAt} variant="dateTimeShortMonth" />
        </TicketSummaryRow>
      </dl>
    </FormSectionCard>
  )
}
