import { AssociationSearchQueryZodObject } from "@repo/models/Association"
import { NAME } from "@repo/utils/configuration"
import { createFileRoute, stripSearchParams } from "@tanstack/react-router"
import { seo } from "../../../configuration.ts"
import { createI18nTranslator } from "../../../i18n/i18n.ts"
import type { NavigationItemKey } from "../../../Layout/HeaderSidebar/useNavigation.tsx"
import { AssociationSearch } from "./-components/AssociationSearch.tsx"

interface RouteComponentProps {}
const RouteComponent: React.FC<RouteComponentProps> = () => {
  const search = Route.useSearch()
  const { auth } = Route.useRouteContext()

  return <AssociationSearch search={search} auth={auth} />
}

export const Route = createFileRoute("/user/associations/")({
  component: RouteComponent,
  validateSearch: AssociationSearchQueryZodObject,
  search: {
    middlewares: [stripSearchParams(AssociationSearchQueryZodObject.parse({}))],
  },
  beforeLoad: () => {
    return { sidebarActiveKey: "associations" as const satisfies NavigationItemKey }
  },
  head: ({ match }) => {
    const t = createI18nTranslator(match.context.i18n)
    return {
      meta: seo({
        title: `${t("Association.labelPlural")} | ${NAME}`,
        description: t("meta.description", { name: NAME }),
      }),
    }
  },
})
