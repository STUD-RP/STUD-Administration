import type { AssociationStatus } from "@repo/models/Association"
import type { LucideIcon } from "lucide-react"
import { CircleCheck, CirclePause } from "lucide-react"
import { useTranslations } from "use-intl"
import type { BadgeVariant } from "../../../Design/Badge/Badge.tsx"
import { Badge } from "../../../Design/Badge/Badge.tsx"

const ASSOCIATION_STATUS_BADGES = {
  active: { variant: "success", Icon: CircleCheck },
  suspended: { variant: "warning", Icon: CirclePause },
} as const satisfies Record<AssociationStatus, { variant: BadgeVariant; Icon: LucideIcon }>

export interface AssociationStatusBadgeProps {
  status: AssociationStatus
}
export const AssociationStatusBadge: React.FC<AssociationStatusBadgeProps> = (props) => {
  const { status } = props
  const t = useTranslations()

  const { variant, Icon } = ASSOCIATION_STATUS_BADGES[status]

  return (
    <Badge variant={variant} leftIcon={<Icon size={13} />}>
      {t(`Association.status.values.${status}`)}
    </Badge>
  )
}
