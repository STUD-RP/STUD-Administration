import { ROUTE_AUTH_WEB_USER } from "@repo/models/AuthUser"
import { Link } from "@tanstack/react-router"
import { useTranslations } from "use-intl"
import { classNames } from "../../configuration.ts"
import { BrandTitle } from "../../Design/Brand/Brand.tsx"
import { Button } from "../../Design/Button/Button.tsx"
import { Sheet, SheetContent, SheetTitle } from "../../Design/Sheet/Sheet.tsx"
import { NavigationSpinner } from "../NavigationSpinner.tsx"
import { useHeaderSidebar } from "./HeaderSidebarContext.tsx"
import type { SidebarNavUserProps } from "./SidebarNavUser/SidebarNavUser.tsx"
import { SidebarNavUser } from "./SidebarNavUser/SidebarNavUser.tsx"
import type { NavigationItem } from "./useNavigation.tsx"
import { useNavigation, useSidebarActiveKey } from "./useNavigation.tsx"

interface SidebarItemProps {
  item: NavigationItem
  isActive: boolean
}
const SidebarItem: React.FC<SidebarItemProps> = (props) => {
  const { item, isActive } = props

  const { mobileSidebar } = useHeaderSidebar()
  const { setFalse: closeMobileSidebar } = mobileSidebar

  return (
    <div className="relative overflow-hidden rounded-xl">
      <Button
        variant={isActive ? "menu-item-active" : "menu-item"}
        className={classNames("[&_svg]:size-4 [&_svg]:shrink-0", {
          "[&_svg]:transition-transform hover:[&_svg]:scale-110": !isActive,
        })}
        asChild
      >
        <Link
          to={item.to}
          aria-current={isActive ? "page" : undefined}
          onClick={closeMobileSidebar}
        >
          {item.icon}
          {item.label}
        </Link>
      </Button>
      {isActive ? (
        <div className="pointer-events-none absolute inset-y-1.5 left-0 w-1 bg-primary" />
      ) : (
        <></>
      )}
    </div>
  )
}

interface SidebarContentProps {
  user: SidebarNavUserProps["user"]
  className?: string
}
const SidebarContent: React.FC<SidebarContentProps> = (props) => {
  const { user, className } = props

  const navigation = useNavigation()
  const sidebarActiveKey = useSidebarActiveKey()

  const { mobileSidebar } = useHeaderSidebar()
  const { setFalse: closeMobileSidebar } = mobileSidebar

  return (
    <div className={classNames("flex h-full w-full flex-col bg-white", className)}>
      <div className="flex h-14 shrink-0 items-center justify-center px-5">
        <Button
          variant="ghost"
          className="text-2xl transition-transform duration-200 select-none hover:scale-105 hover:bg-transparent"
          asChild
        >
          <Link to={ROUTE_AUTH_WEB_USER} onClick={closeMobileSidebar}>
            <BrandTitle />
          </Link>
        </Button>
      </div>

      <div className="flex flex-1 flex-col overflow-y-auto p-2 pt-1">
        <nav className="flex flex-col gap-1">
          {navigation.map((item) => {
            return (
              <SidebarItem key={item.key} item={item} isActive={item.key === sidebarActiveKey} />
            )
          })}
        </nav>
      </div>

      <div className="shrink-0 border-t border-border-default px-2 py-3">
        <SidebarNavUser user={user} />
      </div>
    </div>
  )
}

export interface HeaderSidebarProps extends React.PropsWithChildren {
  user: SidebarNavUserProps["user"]
}
export const HeaderSidebar: React.FC<HeaderSidebarProps> = (props) => {
  const { user, children } = props

  const { desktopSidebar, mobileSidebar } = useHeaderSidebar()
  const { value: isOpenSidebarDesktop } = desktopSidebar
  const { value: isOpenSidebarMobile, setValue: setIsOpenSidebarMobile } = mobileSidebar

  const t = useTranslations()

  return (
    <div className="flex h-dvh w-full">
      <Sheet open={isOpenSidebarMobile} onOpenChange={setIsOpenSidebarMobile}>
        <SheetContent side="left" aria-describedby={undefined}>
          <SheetTitle className="sr-only">{t("actions.sidebar")}</SheetTitle>
          <SidebarContent user={user} />
        </SheetContent>
      </Sheet>

      <aside
        className={classNames(
          "z-20 hidden h-dvh shrink-0 overflow-hidden bg-white shadow-[2px_0_8px_0] shadow-black/6 transition-[width] duration-300 ease-in-out lg:block",
          {
            "w-72": isOpenSidebarDesktop,
            "w-0": !isOpenSidebarDesktop,
          },
        )}
      >
        <SidebarContent user={user} className="w-72" />
      </aside>

      <div className="relative flex h-dvh min-w-0 flex-1 flex-col overflow-hidden">
        <NavigationSpinner />
        {children}
      </div>
    </div>
  )
}
