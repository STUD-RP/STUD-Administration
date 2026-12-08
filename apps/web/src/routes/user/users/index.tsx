import { UserSearchQueryZodObject } from "@repo/models/AuthUser"
import { createFileRoute, stripSearchParams } from "@tanstack/react-router"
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
})
