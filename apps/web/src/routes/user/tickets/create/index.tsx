import { NAME } from "@repo/utils/configuration"
import { createFileRoute } from "@tanstack/react-router"
import { apiClientQuery, seo } from "../../../../configuration.ts"
import { createI18nTranslator } from "../../../../i18n/i18n.ts"
import type { NavigationItemKey } from "../../../../Layout/HeaderSidebar/useNavigation.tsx"
import { TicketCreate } from "../-components/TicketCreate.tsx"

interface RouteComponentProps {}
const RouteComponent: React.FC<RouteComponentProps> = () => {
  const { auth } = Route.useRouteContext()

  return <TicketCreate auth={auth} />
}

export const Route = createFileRoute("/user/tickets/create/")({
  component: RouteComponent,
  beforeLoad: async ({ context }) => {
    await context.queryClient.query(
      apiClientQuery.ticket.getFilterValues.queryOptions({
        input: { headers: { authorization: context.auth.authorization }, query: {} },
      }),
    )
    return { sidebarActiveKey: "tickets" as const satisfies NavigationItemKey }
  },
  head: ({ match }) => {
    const t = createI18nTranslator(match.context.i18n)
    return {
      meta: seo({
        title: `${t("Ticket.create.title")} | ${NAME}`,
        description: t("meta.description", { name: NAME }),
      }),
    }
  },
})
