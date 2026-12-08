import { ROUTE_AUTH_WEB_SIGN_IN } from "@repo/models/AuthUser"
import { createFileRoute, Outlet, redirect, useChildMatches } from "@tanstack/react-router"
import { ErrorNotFound } from "../../Design/Error/ErrorNotFound/ErrorNotFound.tsx"
import { Header } from "../../Layout/HeaderSidebar/Header.tsx"
import { HeaderSidebar } from "../../Layout/HeaderSidebar/HeaderSidebar.tsx"
import { HeaderSidebarProvider } from "../../Layout/HeaderSidebar/HeaderSidebarContext.tsx"

interface RouteComponentProps {}
const RouteComponent: React.FC<RouteComponentProps> = () => {
  const { auth } = Route.useRouteContext()
  const isPagePending = useChildMatches({
    select: (matches) => {
      return matches.some((match) => {
        return match.status === "pending"
      })
    },
  })

  return (
    <HeaderSidebarProvider>
      <HeaderSidebar user={auth.user}>
        {isPagePending ? <Header /> : <></>}
        <Outlet />
      </HeaderSidebar>
    </HeaderSidebarProvider>
  )
}

interface NotFoundComponentProps {}
const NotFoundComponent: React.FC<NotFoundComponentProps> = () => {
  return (
    <>
      <Header />
      <ErrorNotFound />
    </>
  )
}

export const Route = createFileRoute("/user")({
  component: RouteComponent,
  beforeLoad: ({ context, location }) => {
    if (context.auth == null) {
      throw redirect({
        to: ROUTE_AUTH_WEB_SIGN_IN,
        search: { callback: location.href },
      })
    }
    return { auth: context.auth }
  },
  notFoundComponent: NotFoundComponent,
})
