import type { UserRole } from "@repo/models/AuthUser"
import type { LucideIcon } from "lucide-react"
import { Building2, ShieldCheck } from "lucide-react"
import { useTranslations } from "use-intl"
import type { BadgeVariant } from "../../../Design/Badge/Badge.tsx"
import { Badge } from "../../../Design/Badge/Badge.tsx"

const USER_ROLE_BADGES = {
  superAdministrator: { variant: "primary", Icon: ShieldCheck },
  associationAdministrator: { variant: "info", Icon: Building2 },
} as const satisfies Record<UserRole, { variant: BadgeVariant; Icon: LucideIcon }>

export interface UserRoleBadgeProps {
  role: UserRole
}
export const UserRoleBadge: React.FC<UserRoleBadgeProps> = (props) => {
  const { role } = props
  const t = useTranslations()

  const { variant, Icon } = USER_ROLE_BADGES[role]

  return (
    <Badge variant={variant} leftIcon={<Icon size={13} />}>
      {t(`User.role.values.${role}`)}
    </Badge>
  )
}
