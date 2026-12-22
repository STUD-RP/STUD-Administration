import { LogDataSearchQueryZodObject } from "@repo/models/LogData"
import { NAME } from "@repo/utils/configuration"
import { createFileRoute, stripSearchParams } from "@tanstack/react-router"
import { seo } from "../../../configuration.ts"
import { createI18nTranslator } from "../../../i18n/i18n.ts"
import type { NavigationItemKey } from "../../../Layout/HeaderSidebar/useNavigation.tsx"
import { History } from "./-components/History.tsx"

interface RouteComponentProps {}
const RouteComponent: React.FC<RouteComponentProps> = () => {
  const search = Route.useSearch()
  const { auth } = Route.useRouteContext()

  return <History search={search} auth={auth} />
}

export const Route = createFileRoute("/user/history/")({
  component: RouteComponent,
  validateSearch: LogDataSearchQueryZodObject,
  search: {
    middlewares: [stripSearchParams(LogDataSearchQueryZodObject.parse({}))],
  },
  beforeLoad: () => {
    return { sidebarActiveKey: "history" as const satisfies NavigationItemKey }
  },
  head: ({ match }) => {
    const t = createI18nTranslator(match.context.i18n)
    return {
      meta: seo({
        title: `${t("LogData.label")} | ${NAME}`,
        description: t("meta.description", { name: NAME }),
      }),
    }
  },
})
