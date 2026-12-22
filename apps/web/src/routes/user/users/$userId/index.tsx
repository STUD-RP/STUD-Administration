import { getHasErrorCode } from "@repo/api-client"
import { createFileRoute, notFound, stripSearchParams } from "@tanstack/react-router"
import * as z from "zod"
import { apiClientQuery } from "../../../../configuration.ts"
import { HeaderNotFound } from "../../../../Layout/HeaderSidebar/HeaderNotFound.tsx"
import type { NavigationItemKey } from "../../../../Layout/HeaderSidebar/useNavigation.tsx"
import { UserById } from "../-components/UserById.tsx"
import { UserTabZod } from "../-components/userTabs.ts"

const UserSearchParamsZodObject = z.object({
  tab: UserTabZod,
})

interface RouteComponentProps {}
const RouteComponent: React.FC<RouteComponentProps> = () => {
  const { auth } = Route.useRouteContext()
  const { userId } = Route.useParams()
  const search = Route.useSearch()

  return <UserById userId={userId} currentTab={search.tab} auth={auth} />
}

export const Route = createFileRoute("/user/users/$userId/")({
  component: RouteComponent,
  validateSearch: UserSearchParamsZodObject,
  search: {
    middlewares: [stripSearchParams(UserSearchParamsZodObject.parse({}))],
  },
  beforeLoad: async ({ context, params }) => {
    await context.queryClient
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
    return { sidebarActiveKey: "users" as const satisfies NavigationItemKey }
  },
  notFoundComponent: HeaderNotFound,
})
