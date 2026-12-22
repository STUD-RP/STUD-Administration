import type { TicketAuthor } from "@repo/models/Ticket"
import { Headset } from "lucide-react"
import { useTranslations } from "use-intl"
import { Badge } from "../../../../Design/Badge/Badge.tsx"

export interface TicketAuthorDisplayProps {
  author: TicketAuthor
}
export const TicketAuthorDisplay: React.FC<TicketAuthorDisplayProps> = (props) => {
  const { author } = props
  const t = useTranslations()

  if (author.user == null) {
    return <>{t("Ticket.author.unknown")}</>
  }
  return (
    <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
      {author.user.displayName}
      {author.user.role === "superAdministrator" ? (
        <Badge variant="primary" leftIcon={<Headset size={13} />}>
          {t("Ticket.author.support")}
        </Badge>
      ) : (
        <></>
      )}
    </span>
  )
}
