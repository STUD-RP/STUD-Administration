import { getHasErrorCode } from "@repo/api-client"
import { LogDataSearchQueryZod } from "@repo/models/LogData"
import { NAME } from "@repo/utils/configuration"
import { createFileRoute, notFound, stripSearchParams } from "@tanstack/react-router"
import * as z from "zod"
import { apiClientQuery, seo } from "../../../../configuration.ts"
import { createI18nTranslator } from "../../../../i18n/i18n.ts"
import { HeaderNotFound } from "../../../../Layout/HeaderSidebar/HeaderNotFound.tsx"
import type { NavigationItemKey } from "../../../../Layout/HeaderSidebar/useNavigation.tsx"
import { UserById } from "../-components/UserById.tsx"
import { UserTabZod } from "../-components/userTabs.ts"

const UserSearchParamsZodObject = z.object({
  tab: UserTabZod,
  ...LogDataSearchQueryZod,
})

interface RouteComponentProps {}
const RouteComponent: React.FC<RouteComponentProps> = () => {
  const { auth } = Route.useRouteContext()
  const { userId } = Route.useParams()
  const { tab, ...historySearch } = Route.useSearch()

  return <UserById userId={userId} currentTab={tab} historySearch={historySearch} auth={auth} />
}

export const Route = createFileRoute("/user/users/$userId/")({
  component: RouteComponent,
  validateSearch: UserSearchParamsZodObject,
  search: {
    middlewares: [stripSearchParams(UserSearchParamsZodObject.parse({}))],
  },
  beforeLoad: async ({ context, params }) => {
    const { displayName } = await context.queryClient
      .query(
        apiClientQuery.user.get.queryOptions({
          input: {
            headers: { authorization: context.auth.authorization },
            params: { id: params.userId },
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
      sidebarActiveKey: "users" as const satisfies NavigationItemKey,
      userDisplayName: displayName,
    }
  },
  head: ({ match }) => {
    if (match.status === "error") {
      return {}
    }
    const t = createI18nTranslator(match.context.i18n)
    const title =
      match.status === "notFound" ? t("errors.pageNotFound") : match.context.userDisplayName
    return {
      meta: seo({
        title: `${title} | ${NAME}`,
        description: t("meta.description", { name: NAME }),
      }),
    }
  },
  notFoundComponent: HeaderNotFound,
})
