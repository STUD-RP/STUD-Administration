import { createFileRoute } from "@tanstack/react-router"
import { useTranslations } from "use-intl"
import { Header } from "../../../Layout/HeaderSidebar/Header.tsx"
import type { NavigationItemKey } from "../../../Layout/HeaderSidebar/useNavigation.tsx"
import { MainLayout } from "../../../Layout/MainLayout/MainLayout.tsx"

interface RouteComponentProps {}
const RouteComponent: React.FC<RouteComponentProps> = () => {
  const t = useTranslations()

  return (
    <>
      <Header title={t("User.labelPlural")} />
      <MainLayout className="p-3 sm:p-4">users</MainLayout>
    </>
  )
}

export const Route = createFileRoute("/user/users/")({
  component: RouteComponent,
  beforeLoad: () => {
    return { sidebarActiveKey: "users" as const satisfies NavigationItemKey }
  },
})
