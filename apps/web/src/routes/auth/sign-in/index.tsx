import { CallbackZod, ROUTE_AUTH_WEB_SIGN_IN_START } from "@repo/models/AuthUser"
import { BooleanZod, getDefaultCatchZod } from "@repo/models/Entity"
import { NAME } from "@repo/utils/configuration"
import { stringifySearchParams } from "@repo/utils/url"
import { createFileRoute, stripSearchParams } from "@tanstack/react-router"
import * as z from "zod"
import { seo } from "../../../configuration.ts"
import { createI18nTranslator } from "../../../i18n/i18n.ts"
import { AuthSignInUI } from "../-components/AuthSignInUI.tsx"

interface RouteComponentProps {}
const RouteComponent: React.FC<RouteComponentProps> = () => {
  const { callback, hasFailed } = Route.useSearch()

  return (
    <AuthSignInUI
      signInURL={`${ROUTE_AUTH_WEB_SIGN_IN_START}${stringifySearchParams({ callback: callback ?? undefined })}`}
      hasFailed={hasFailed}
    />
  )
}

const SearchParamsZodObject = z.object({
  callback: getDefaultCatchZod(CallbackZod, null),
  hasFailed: getDefaultCatchZod(BooleanZod, false),
})

export const Route = createFileRoute("/auth/sign-in/")({
  component: RouteComponent,
  validateSearch: SearchParamsZodObject,
  search: {
    middlewares: [stripSearchParams(SearchParamsZodObject.parse({}))],
  },
  head: ({ match }) => {
    const t = createI18nTranslator(match.context.i18n)
    return {
      meta: seo({
        title: `${t("actions.signIn")} | ${NAME}`,
        description: t("meta.description", { name: NAME }),
      }),
    }
  },
})
