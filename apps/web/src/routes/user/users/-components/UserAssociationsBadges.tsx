import type { UserSearchItem } from "@repo/models/AuthUser"
import { Globe } from "lucide-react"
import { use } from "react"
import { useTranslations } from "use-intl"
import { Badge, BadgeHeadingContext } from "../../../../Design/Badge/Badge.tsx"

export interface UserAssociationsBadgesProps {
  user: Pick<UserSearchItem, "role" | "associations">
}
export const UserAssociationsBadges: React.FC<UserAssociationsBadgesProps> = (props) => {
  const { user } = props
  const t = useTranslations()
  const isHeading = use(BadgeHeadingContext)

  if (user.role === "superAdministrator") {
    return (
      <Badge variant="primary" leftIcon={<Globe size={13} />}>
        {t("User.associations.all")}
      </Badge>
    )
  }

  if (user.associations.length <= 0) {
    return <></>
  }

  if (isHeading) {
    return user.associations
      .map((association) => {
        return association.name
      })
      .join(", ")
  }

  return (
    <span className="-my-0.5 inline-block align-top">
      {user.associations.map((association) => {
        return (
          <Badge key={association.id} className="my-0.5 mr-1 last:mr-0">
            {association.name}
          </Badge>
        )
      })}
    </span>
  )
}
