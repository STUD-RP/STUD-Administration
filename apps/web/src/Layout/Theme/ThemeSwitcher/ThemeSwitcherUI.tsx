import { useTranslations } from "use-intl"
import { Button } from "../../../Design/Button/Button.tsx"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "../../../Design/DropdownMenu/DropdownMenu.tsx"
import { TooltipHelper } from "../../../Design/Tooltip/Tooltip.tsx"
import type { ThemeState } from "../theme.functions.ts"
import { THEME_ICONS } from "../themeIcons.ts"
import { ThemeMenuRadioGroup } from "../ThemeMenuRadioGroup.tsx"

export interface ThemeSwitcherUIProps extends ThemeState {
  className?: string
}
export const ThemeSwitcherUI: React.FC<ThemeSwitcherUIProps> = (props) => {
  const { theme, onThemeChange, className } = props

  const t = useTranslations()

  const ThemeIcon = THEME_ICONS[theme]

  return (
    <DropdownMenu>
      <TooltipHelper label={t("User.theme.label")}>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className={className} aria-label={t("User.theme.label")}>
            <ThemeIcon className="size-5" />
          </Button>
        </DropdownMenuTrigger>
      </TooltipHelper>

      <DropdownMenuContent align="end">
        <ThemeMenuRadioGroup theme={theme} onThemeChange={onThemeChange} />
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
