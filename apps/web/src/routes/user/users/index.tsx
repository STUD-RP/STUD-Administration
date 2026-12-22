import { UserSearchQueryZodObject } from "@repo/models/AuthUser"
import { NAME } from "@repo/utils/configuration"
import { createFileRoute, stripSearchParams } from "@tanstack/react-router"
import { seo } from "../../../configuration.ts"
import { createI18nTranslator } from "../../../i18n/i18n.ts"
import type { NavigationItemKey } from "../../../Layout/HeaderSidebar/useNavigation.tsx"
import { UserSearch } from "./-components/UserSearch.tsx"

interface RouteComponentProps {}
const RouteComponent: React.FC<RouteComponentProps> = () => {
  const search = Route.useSearch()
  const { auth } = Route.useRouteContext()

  return <UserSearch search={search} auth={auth} />
}

export const Route = createFileRoute("/user/users/")({
  component: RouteComponent,
  validateSearch: UserSearchQueryZodObject,
  search: {
    middlewares: [stripSearchParams(UserSearchQueryZodObject.parse({}))],
  },
  beforeLoad: () => {
    return { sidebarActiveKey: "users" as const satisfies NavigationItemKey }
  },
  head: ({ match }) => {
    const t = createI18nTranslator(match.context.i18n)
    return {
      meta: seo({
        title: `${t("User.labelPlural")} | ${NAME}`,
        description: t("meta.description", { name: NAME }),
      }),
    }
  },
})
