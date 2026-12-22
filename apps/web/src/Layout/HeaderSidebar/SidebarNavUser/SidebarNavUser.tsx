import { ROUTE_AUTH_WEB_SIGN_IN } from "@repo/models/AuthUser"
import { getTimezoneLabel, TIMEZONES } from "@repo/models/I18n"
import { KEYCLOAK_ISSUER } from "@repo/utils/configuration"
import { getTimeZone } from "@repo/utils/date"
import { useMutation } from "@tanstack/react-query"
import { useLocale, useTimeZone, useTranslations } from "use-intl"
import { signOutAuthServer } from "../../../auth.functions.ts"
import { useAsyncHandler } from "../../../Hook/useAsyncHandler.ts"
import { useI18nMutation, useTimezoneMutation } from "../../../i18n/i18n.functions.ts"
import { useTheme } from "../../Theme/theme.functions.ts"
import type { SidebarNavUserUIProps } from "./SidebarNavUserUI.tsx"
import { SidebarNavUserUI } from "./SidebarNavUserUI.tsx"

export interface SidebarNavUserProps {
  user: SidebarNavUserUIProps["user"]
}
export const SidebarNavUser: React.FC<SidebarNavUserProps> = (props) => {
  const { user } = props

  const i18nLocaleCurrent = useLocale()
  const i18nMutation = useI18nMutation()
  const timezoneCurrent = useTimeZone() ?? getTimeZone()
  const timezoneMutation = useTimezoneMutation()
  const { theme, onThemeChange } = useTheme()
  const signOutMutation = useMutation({
    mutationFn: async () => {
      await signOutAuthServer()
    },
  })
  const { handleAsync } = useAsyncHandler()
  const t = useTranslations()

  return (
    <SidebarNavUserUI
      user={user}
      i18nLocaleCurrent={i18nLocaleCurrent}
      onI18nLocaleChange={async (i18nLocale) => {
        await handleAsync({
          handle: async () => {
            await i18nMutation.mutateAsync(i18nLocale)
          },
        })
      }}
      timezoneCurrent={timezoneCurrent}
      timezones={TIMEZONES}
      onTimezoneChange={async (input) => {
        await handleAsync({
          success: t("User.timezone.updated", { timezone: getTimezoneLabel(input.timezone) }),
          handle: async () => {
            await timezoneMutation.mutateAsync(input)
          },
        })
      }}
      theme={theme}
      onThemeChange={onThemeChange}
      accountURL={`${KEYCLOAK_ISSUER}/account`}
      onSignOut={async () => {
        await handleAsync({
          handle: async () => {
            await signOutMutation.mutateAsync()
            window.location.assign(ROUTE_AUTH_WEB_SIGN_IN)
          },
        })
      }}
    />
  )
}
