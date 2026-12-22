import type { Theme } from "@repo/models/AuthUser"
import { useTranslations } from "use-intl"
import type { BadgeVariant } from "../../Design/Badge/Badge.tsx"
import { Badge } from "../../Design/Badge/Badge.tsx"
import { THEME_ICONS } from "./themeIcons.ts"

const THEME_BADGE_VARIANTS = {
  system: "neutral",
  light: "warning",
  dark: "info",
} as const satisfies Record<Theme, BadgeVariant>

export interface ThemeBadgeProps {
  theme: Theme
}
export const ThemeBadge: React.FC<ThemeBadgeProps> = (props) => {
  const { theme } = props
  const t = useTranslations()

  const ThemeIcon = THEME_ICONS[theme]

  return (
    <Badge variant={THEME_BADGE_VARIANTS[theme]} leftIcon={<ThemeIcon size={13} />}>
      {t(`User.theme.values.${theme}`)}
    </Badge>
  )
}
