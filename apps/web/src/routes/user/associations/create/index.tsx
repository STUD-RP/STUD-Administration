import { NAME } from "@repo/utils/configuration"
import { createFileRoute, notFound } from "@tanstack/react-router"
import { seo } from "../../../../configuration.ts"
import { createI18nTranslator } from "../../../../i18n/i18n.ts"
import { HeaderNotFound } from "../../../../Layout/HeaderSidebar/HeaderNotFound.tsx"
import type { NavigationItemKey } from "../../../../Layout/HeaderSidebar/useNavigation.tsx"
import { AssociationCreate } from "../-components/AssociationCreate.tsx"

interface RouteComponentProps {}
const RouteComponent: React.FC<RouteComponentProps> = () => {
  const { auth } = Route.useRouteContext()

  return <AssociationCreate auth={auth} />
}

export const Route = createFileRoute("/user/associations/create/")({
  component: RouteComponent,
  beforeLoad: ({ context }) => {
    if (context.auth.user.role !== "superAdministrator") {
      throw notFound()
    }
    return { sidebarActiveKey: "associations" as const satisfies NavigationItemKey }
  },
  head: ({ match }) => {
    const t = createI18nTranslator(match.context.i18n)
    const title =
      match.status === "notFound" ? t("errors.pageNotFound") : t("Association.create.title")
    return {
      meta: seo({
        title: `${title} | ${NAME}`,
        description: t("meta.description", { name: NAME }),
      }),
    }
  },
  notFoundComponent: HeaderNotFound,
})
