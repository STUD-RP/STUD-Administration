import { AssociationSearchQueryZodObject } from "@repo/models/Association"
import { createFileRoute, stripSearchParams } from "@tanstack/react-router"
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
})
