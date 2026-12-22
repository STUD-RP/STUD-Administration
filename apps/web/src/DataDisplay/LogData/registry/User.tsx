import type { Theme, UserRole } from "@repo/models/AuthUser"
import type { I18nLocale, Timezone } from "@repo/models/I18n"
import { getTimezoneLabel, I18N_LOCALE_LABELS } from "@repo/models/I18n"
import { UserRound } from "lucide-react"
import { ThemeBadge } from "../../../Layout/Theme/ThemeBadge.tsx"
import { UserRoleBadge } from "../../AuthUser/UserRoleBadge/UserRoleBadge.tsx"
import { LogDataBadgesDisplay } from "../renderers/LogDataBadgesDisplay.tsx"
import { LogDataBooleanDisplay } from "../renderers/LogDataBooleanDisplay.tsx"
import { LogDataStringDisplay } from "../renderers/LogDataStringDisplay.tsx"
import type { LogDataDisplayProps, LogDataEntityConfig } from "./_types.ts"

const RoleDisplay: React.FC<LogDataDisplayProps<UserRole>> = (props) => {
  const { value } = props

  return <UserRoleBadge role={value} />
}

const I18nLocaleDisplay: React.FC<LogDataDisplayProps<I18nLocale>> = (props) => {
  const { value } = props

  return <>{I18N_LOCALE_LABELS[value]}</>
}

const TimezoneDisplay: React.FC<LogDataDisplayProps<Timezone>> = (props) => {
  const { value } = props

  return <>{getTimezoneLabel(value)}</>
}

const ThemeDisplay: React.FC<LogDataDisplayProps<Theme>> = (props) => {
  const { value } = props

  return <ThemeBadge theme={value} />
}

export const USER_LOG_DATA_CONFIG: LogDataEntityConfig<"User"> = {
  labelKey: "User.label",
  Icon: UserRound,
  getLinkProps: (userId) => {
    return { to: "/user/users/$userId", params: { userId } }
  },
  fields: {
    displayName: { labelKey: "User.displayName.label", Display: LogDataStringDisplay },
    email: { labelKey: "User.email.label", Display: LogDataStringDisplay },
    role: { labelKey: "User.role.label", Display: RoleDisplay },
    associations: { labelKey: "User.associations.label", Display: LogDataBadgesDisplay },
    i18nLocale: { labelKey: "i18n.language", Display: I18nLocaleDisplay },
    timezone: { labelKey: "User.timezone.label", Display: TimezoneDisplay },
    timezoneAutoDetected: {
      labelKey: "User.timezoneAutoDetected.label",
      Display: LogDataBooleanDisplay,
    },
    theme: { labelKey: "User.theme.label", Display: ThemeDisplay },
  },
}
