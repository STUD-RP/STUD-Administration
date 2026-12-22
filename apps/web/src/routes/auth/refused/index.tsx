import { ROUTE_AUTH_WEB_SIGN_IN } from "@repo/models/AuthUser"
import { KEYCLOAK_WEB_CLIENT_ID, KEYCLOAK_ISSUER, NAME, WEB_URL } from "@repo/utils/configuration"
import { stringifySearchParams } from "@repo/utils/url"
import { createFileRoute } from "@tanstack/react-router"
import { seo } from "../../../configuration.ts"
import { createI18nTranslator } from "../../../i18n/i18n.ts"
import { AuthRefusedUI } from "../-components/AuthRefusedUI.tsx"

const ACCOUNT_SWITCH_URL = `${KEYCLOAK_ISSUER}/protocol/openid-connect/logout${stringifySearchParams(
  {
    client_id: KEYCLOAK_WEB_CLIENT_ID,
    post_logout_redirect_uri: `${WEB_URL}${ROUTE_AUTH_WEB_SIGN_IN}`,
  },
)}`

interface RouteComponentProps {}
const RouteComponent: React.FC<RouteComponentProps> = () => {
  return <AuthRefusedUI accountSwitchURL={ACCOUNT_SWITCH_URL} />
}

export const Route = createFileRoute("/auth/refused/")({
  component: RouteComponent,
  head: ({ match }) => {
    const t = createI18nTranslator(match.context.i18n)
    return {
      meta: seo({
        title: `${t("User.refused.title")} | ${NAME}`,
        description: t("meta.description", { name: NAME }),
      }),
    }
  },
})
