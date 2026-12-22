import type { LinkProps } from "@tanstack/react-router"
import { useMatches } from "@tanstack/react-router"
import { Building2, HandCoins, History, Users } from "lucide-react"
import { useTranslations } from "use-intl"

const NAVIGATION_ITEM_KEYS = ["associations", "commissions", "users", "history"] as const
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
      key: "associations",
      label: t("Association.labelPlural"),
      icon: <Building2 />,
      to: "/user/associations",
    },
    {
      key: "commissions",
      label: t("Payment.commissions"),
      icon: <HandCoins />,
      to: "/user/commissions",
    },
    {
      key: "users",
      label: t("User.labelPlural"),
      icon: <Users />,
      to: "/user/users",
    },
    {
      key: "history",
      label: t("LogData.label"),
      icon: <History />,
      to: "/user/history",
    },
  ]
}
