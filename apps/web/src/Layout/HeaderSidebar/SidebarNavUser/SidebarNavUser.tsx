import { ROUTE_AUTH_WEB_SIGN_IN } from "@repo/models/AuthUser"
import { useMutation } from "@tanstack/react-query"
import { useLocale } from "use-intl"
import { signOutAuthServer } from "../../../auth.functions.ts"
import { useAsyncHandler } from "../../../Hook/useAsyncHandler.ts"
import { useI18nMutation } from "../../../i18n/i18n.functions.ts"
import type { SidebarNavUserUIProps } from "./SidebarNavUserUI.tsx"
import { SidebarNavUserUI } from "./SidebarNavUserUI.tsx"

export interface SidebarNavUserProps {
  user: SidebarNavUserUIProps["user"]
}
export const SidebarNavUser: React.FC<SidebarNavUserProps> = (props) => {
  const { user } = props

  const i18nLocaleCurrent = useLocale()
  const i18nMutation = useI18nMutation()
  const signOutMutation = useMutation({
    mutationFn: async () => {
      await signOutAuthServer()
    },
  })
  const { handleAsync } = useAsyncHandler()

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
