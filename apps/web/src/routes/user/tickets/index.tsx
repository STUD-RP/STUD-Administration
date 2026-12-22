import { TicketSearchQueryZodObject } from "@repo/models/Ticket"
import { NAME } from "@repo/utils/configuration"
import { createFileRoute, stripSearchParams } from "@tanstack/react-router"
import { seo } from "../../../configuration.ts"
import { createI18nTranslator } from "../../../i18n/i18n.ts"
import type { NavigationItemKey } from "../../../Layout/HeaderSidebar/useNavigation.tsx"
import { TicketSearch } from "./-components/TicketSearch.tsx"

interface RouteComponentProps {}
const RouteComponent: React.FC<RouteComponentProps> = () => {
  const search = Route.useSearch()
  const { auth } = Route.useRouteContext()

  return <TicketSearch search={search} auth={auth} />
}

export const Route = createFileRoute("/user/tickets/")({
  component: RouteComponent,
  validateSearch: TicketSearchQueryZodObject,
  search: {
    middlewares: [stripSearchParams(TicketSearchQueryZodObject.parse({}))],
  },
  beforeLoad: () => {
    return { sidebarActiveKey: "tickets" as const satisfies NavigationItemKey }
  },
  head: ({ match }) => {
    const t = createI18nTranslator(match.context.i18n)
    return {
      meta: seo({
        title: `${t("Ticket.labelPlural")} | ${NAME}`,
        description: t("meta.description", { name: NAME }),
      }),
    }
  },
})
