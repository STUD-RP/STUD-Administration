import type { TicketMessage } from "@repo/models/Ticket"
import { useTranslations } from "use-intl"
import { classNames } from "../../../../configuration.ts"
import { DateDisplay } from "../../../../DataDisplay/DateDisplay/DateDisplay.tsx"
import { TicketAuthorDisplay } from "./TicketAuthorDisplay.tsx"

export interface TicketThreadProps {
  messages: TicketMessage[]
}
export const TicketThread: React.FC<TicketThreadProps> = (props) => {
  const { messages } = props
  const t = useTranslations()

  return (
    <ol aria-label={t("Ticket.messages")} className="flex flex-col gap-4">
      {messages.map((message) => {
        const isFromSupport = message.author.user?.role === "superAdministrator"
        return (
          <li
            key={message.id}
            className={classNames(
              "flex flex-col gap-2 rounded-xl border px-4 py-3",
              isFromSupport
                ? "border-primary/30 bg-primary/5 sm:ml-12"
                : "border-border-default bg-white sm:mr-12",
            )}
          >
            <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm">
              <span className="font-semibold text-content-primary">
                <TicketAuthorDisplay author={message.author} />
              </span>
              <time dateTime={message.sentAt.toISOString()} className="text-content-secondary">
                <DateDisplay value={message.sentAt} variant="dateTimeShortMonth" />
              </time>
            </header>
            <p className="text-sm wrap-anywhere whitespace-pre-wrap text-content-primary">
              {message.body}
            </p>
          </li>
        )
      })}
    </ol>
  )
}
