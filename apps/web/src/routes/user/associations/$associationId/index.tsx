import { getHasErrorCode } from "@repo/api-client"
import { AccountingPeriodZod } from "@repo/models/AccountingEntry"
import { LogDataSearchQueryZod } from "@repo/models/LogData"
import { NAME } from "@repo/utils/configuration"
import { createFileRoute, notFound, stripSearchParams } from "@tanstack/react-router"
import * as z from "zod"
import { apiClientQuery, seo } from "../../../../configuration.ts"
import { PaymentYearFilterZod } from "../../../../DataDisplay/Payment/paymentYearFilter.ts"
import { createI18nTranslator } from "../../../../i18n/i18n.ts"
import { HeaderNotFound } from "../../../../Layout/HeaderSidebar/HeaderNotFound.tsx"
import type { NavigationItemKey } from "../../../../Layout/HeaderSidebar/useNavigation.tsx"
import { AssociationById } from "../-components/AssociationById.tsx"
import { AssociationTabZod } from "../-components/associationTabs.ts"

const AssociationSearchParamsZodObject = z.object({
  tab: AssociationTabZod,
  year: PaymentYearFilterZod,
  ...AccountingPeriodZod,
  ...LogDataSearchQueryZod,
})

interface RouteComponentProps {}
const RouteComponent: React.FC<RouteComponentProps> = () => {
  const { auth } = Route.useRouteContext()
  const { associationId } = Route.useParams()
  const { tab, year, accountingFrom, accountingTo, ...historySearch } = Route.useSearch()

  return (
    <AssociationById
      associationId={associationId}
      currentTab={tab}
      summarySearch={{ year, accountingFrom, accountingTo }}
      historySearch={historySearch}
      auth={auth}
    />
  )
}

export const Route = createFileRoute("/user/associations/$associationId/")({
  component: RouteComponent,
  validateSearch: AssociationSearchParamsZodObject,
  search: {
    middlewares: [stripSearchParams(AssociationSearchParamsZodObject.parse({}))],
  },
  beforeLoad: async ({ context, params }) => {
    const { name } = await context.queryClient
      .query(
        apiClientQuery.association.get.queryOptions({
          input: {
            headers: { authorization: context.auth.authorization },
            params: { id: params.associationId },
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
      sidebarActiveKey: "associations" as const satisfies NavigationItemKey,
      associationName: name,
    }
  },
  head: ({ match }) => {
    if (match.status === "error") {
      return {}
    }
    const t = createI18nTranslator(match.context.i18n)
    const title =
      match.status === "notFound" ? t("errors.pageNotFound") : match.context.associationName
    return {
      meta: seo({
        title: `${title} | ${NAME}`,
        description: t("meta.description", { name: NAME }),
      }),
    }
  },
  notFoundComponent: HeaderNotFound,
})
