import { CommissionSearchQueryZod } from "@repo/models/Payment"
import { NAME } from "@repo/utils/configuration"
import { createFileRoute, stripSearchParams } from "@tanstack/react-router"
import * as z from "zod"
import { seo } from "../../../configuration.ts"
import { PaymentYearFilterZod } from "../../../DataDisplay/Payment/paymentYearFilter.ts"
import { createI18nTranslator } from "../../../i18n/i18n.ts"
import type { NavigationItemKey } from "../../../Layout/HeaderSidebar/useNavigation.tsx"
import { CommissionSearch } from "./-components/CommissionSearch.tsx"

const CommissionSearchParamsZodObject = z.object({
  year: PaymentYearFilterZod,
  ...CommissionSearchQueryZod,
})

interface RouteComponentProps {}
const RouteComponent: React.FC<RouteComponentProps> = () => {
  const { year, ...search } = Route.useSearch()
  const { auth } = Route.useRouteContext()

  return <CommissionSearch yearFilter={year} search={search} auth={auth} />
}

export const Route = createFileRoute("/user/commissions/")({
  component: RouteComponent,
  validateSearch: CommissionSearchParamsZodObject,
  search: {
    middlewares: [stripSearchParams(CommissionSearchParamsZodObject.parse({}))],
  },
  beforeLoad: () => {
    return { sidebarActiveKey: "commissions" as const satisfies NavigationItemKey }
  },
  head: ({ match }) => {
    const t = createI18nTranslator(match.context.i18n)
    return {
      meta: seo({
        title: `${t("Payment.commissions")} | ${NAME}`,
        description: t("meta.description", { name: NAME }),
      }),
    }
  },
})
