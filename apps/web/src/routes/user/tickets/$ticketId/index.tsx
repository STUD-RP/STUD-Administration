import { getHasErrorCode } from "@repo/api-client"
import { LogDataSearchQueryZod } from "@repo/models/LogData"
import { NAME } from "@repo/utils/configuration"
import { createFileRoute, notFound, stripSearchParams } from "@tanstack/react-router"
import * as z from "zod"
import { apiClientQuery, seo } from "../../../../configuration.ts"
import { createI18nTranslator } from "../../../../i18n/i18n.ts"
import { HeaderNotFound } from "../../../../Layout/HeaderSidebar/HeaderNotFound.tsx"
import type { NavigationItemKey } from "../../../../Layout/HeaderSidebar/useNavigation.tsx"
import { TicketById } from "../-components/TicketById.tsx"
import { TicketTabZod } from "../-components/ticketTabs.ts"

const TicketSearchParamsZodObject = z.object({
  tab: TicketTabZod,
  ...LogDataSearchQueryZod,
})

interface RouteComponentProps {}
const RouteComponent: React.FC<RouteComponentProps> = () => {
  const { auth } = Route.useRouteContext()
  const { ticketId } = Route.useParams()
  const { tab, ...historySearch } = Route.useSearch()

  return (
    <TicketById ticketId={ticketId} currentTab={tab} historySearch={historySearch} auth={auth} />
  )
}

export const Route = createFileRoute("/user/tickets/$ticketId/")({
  component: RouteComponent,
  validateSearch: TicketSearchParamsZodObject,
  search: {
    middlewares: [stripSearchParams(TicketSearchParamsZodObject.parse({}))],
  },
  beforeLoad: async ({ context, params }) => {
    const { subject } = await context.queryClient
      .query(
        apiClientQuery.ticket.get.queryOptions({
          input: {
            headers: { authorization: context.auth.authorization },
            params: { id: params.ticketId },
          },
        }),
      )
      .catch((error: unknown) => {
        if (getHasErrorCode(error, "NOT_FOUND") || getHasErrorCode(error, "BAD_REQUEST")) {
          throw notFound()
        }
        throw error
      })
    return {
      sidebarActiveKey: "tickets" as const satisfies NavigationItemKey,
      ticketSubject: subject,
    }
  },
  head: ({ match }) => {
    if (match.status === "error") {
      return {}
    }
    const t = createI18nTranslator(match.context.i18n)
    const title =
      match.status === "notFound" ? t("errors.pageNotFound") : match.context.ticketSubject
    return {
      meta: seo({
        title: `${title} | ${NAME}`,
        description: t("meta.description", { name: NAME }),
      }),
    }
  },
  notFoundComponent: HeaderNotFound,
})
