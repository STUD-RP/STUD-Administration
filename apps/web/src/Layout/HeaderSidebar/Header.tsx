import { PanelLeftClose, PanelLeftOpen } from "lucide-react"
import { useTranslations } from "use-intl"
import { classNames } from "../../configuration.ts"
import { Button } from "../../Design/Button/Button.tsx"
import { Separator } from "../../Design/Separator/Separator.tsx"
import { TooltipHelper } from "../../Design/Tooltip/Tooltip.tsx"
import { useHeaderSidebar } from "./HeaderSidebarContext.tsx"
import { useNavigation, useSidebarActiveKey } from "./useNavigation.tsx"

export interface HeaderProps {
  title?: string
  content?: React.ReactNode
}
export const Header: React.FC<HeaderProps> = (props) => {
  const { title, content } = props

  const { desktopSidebar, mobileSidebar } = useHeaderSidebar()
  const { value: isOpenSidebarDesktop, toggle: toggleSidebarDesktop } = desktopSidebar
  const { setTrue: openSidebarMobile } = mobileSidebar

  const t = useTranslations()
  const navigation = useNavigation()
  const sidebarActiveKey = useSidebarActiveKey()
  const navigationItem = navigation.find((item) => {
    return item.key === sidebarActiveKey
  })

  const isTitleHiddenOnMobile = content != null && navigationItem != null

  const sidebarDesktopToggleLabel = isOpenSidebarDesktop
    ? t("actions.closeSidebar")
    : t("actions.openSidebar")

  return (
    <header className="relative z-30 flex h-14 shrink-0 items-center justify-between gap-2 bg-white px-3 shadow-[0_2px_8px_0] shadow-black/6 sm:gap-3 sm:px-4">
      <div
        className={classNames("flex min-w-0 items-center gap-2 sm:gap-3", {
          "shrink-0 sm:shrink": isTitleHiddenOnMobile,
        })}
      >
        <div className="hidden shrink-0 lg:flex">
          <TooltipHelper label={sidebarDesktopToggleLabel}>
            <Button
              variant="ghost"
              aria-label={sidebarDesktopToggleLabel}
              onClick={toggleSidebarDesktop}
            >
              {isOpenSidebarDesktop ? (
                <PanelLeftClose className="size-5" />
              ) : (
                <PanelLeftOpen className="size-5" />
              )}
            </Button>
          </TooltipHelper>
        </div>

        <Button
          variant="ghost"
          className="shrink-0 lg:hidden"
          aria-label={t("actions.openSidebar")}
          onClick={openSidebarMobile}
        >
          <PanelLeftOpen className="size-5" />
        </Button>

        <Separator orientation="vertical" />

        <h1 className="flex min-w-0 items-center gap-1.5 text-base font-medium text-content-primary">
          {navigationItem == null ? (
            <></>
          ) : (
            <span className="flex shrink-0 items-center text-primary [&_svg]:size-5">
              {navigationItem.icon}
            </span>
          )}
          <span className={classNames("truncate", { "hidden sm:inline": isTitleHiddenOnMobile })}>
            {title}
          </span>
        </h1>
      </div>

      {content == null ? (
        <></>
      ) : (
        <div className="flex min-w-0 flex-1 items-center justify-center gap-1.5 sm:min-w-auto sm:gap-3">
          {content}
        </div>
      )}
    </header>
  )
}
