import type { UserRole } from "@repo/models/AuthUser"
import type { LucideIcon } from "lucide-react"
import { Building2, ShieldCheck } from "lucide-react"
import { useTranslations } from "use-intl"
import type { BadgeVariant } from "../../../../Design/Badge/Badge.tsx"
import { Badge } from "../../../../Design/Badge/Badge.tsx"

const USER_ROLE_BADGES = {
  superAdministrator: { variant: "primary", Icon: ShieldCheck },
  associationAdministrator: { variant: "info", Icon: Building2 },
} as const satisfies Record<UserRole, { variant: BadgeVariant; Icon: LucideIcon }>

export interface UserRoleIconProps {
  role: UserRole
}
export const UserRoleIcon: React.FC<UserRoleIconProps> = (props) => {
  const { role } = props

  const { Icon } = USER_ROLE_BADGES[role]

  return <Icon size={13} />
}

export interface UserRoleBadgeProps {
  role: UserRole
}
export const UserRoleBadge: React.FC<UserRoleBadgeProps> = (props) => {
  const { role } = props
  const t = useTranslations()

  return (
    <Badge variant={USER_ROLE_BADGES[role].variant} leftIcon={<UserRoleIcon role={role} />}>
      {t(`User.role.values.${role}`)}
    </Badge>
  )
}
