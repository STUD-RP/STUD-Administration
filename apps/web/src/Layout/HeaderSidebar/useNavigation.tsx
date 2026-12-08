import type { LinkProps } from "@tanstack/react-router"
import { useMatches } from "@tanstack/react-router"
import { Users } from "lucide-react"
import { useTranslations } from "use-intl"

const NAVIGATION_ITEM_KEYS = ["users"] as const
export type NavigationItemKey = (typeof NAVIGATION_ITEM_KEYS)[number]

export interface NavigationItem {
  key: NavigationItemKey
  label: string
  icon: React.ReactNode
  to: LinkProps["to"]
}

export const useSidebarActiveKey = (): NavigationItemKey | null => {
  return useMatches({
    select: (matches) => {
      return matches.at(-1)?.context.sidebarActiveKey ?? null
    },
  })
}

export const useNavigation = (): NavigationItem[] => {
  const t = useTranslations()

  return [
    {
      key: "users",
      label: t("User.labelPlural"),
      icon: <Users />,
      to: "/user/users",
    },
  ]
}
