import { THEMES, ThemeZod } from "@repo/models/AuthUser"
import { useTranslations } from "use-intl"
import {
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
} from "../../Design/DropdownMenu/DropdownMenu.tsx"
import type { ThemeState } from "./theme.functions.ts"
import { THEME_ICONS } from "./themeIcons.ts"

export interface ThemeMenuRadioGroupProps extends ThemeState {}
export const ThemeMenuRadioGroup: React.FC<ThemeMenuRadioGroupProps> = (props) => {
  const { theme: themeCurrent, onThemeChange } = props

  const t = useTranslations()

  return (
    <DropdownMenuRadioGroup
      value={themeCurrent}
      onValueChange={async (value) => {
        const theme = ThemeZod.parse(value)
        if (theme === themeCurrent) {
          return
        }
        await onThemeChange(theme)
      }}
    >
      {THEMES.map((theme) => {
        const ThemeIcon = THEME_ICONS[theme]
        return (
          <DropdownMenuRadioItem key={theme} value={theme}>
            <ThemeIcon />
            {t(`User.theme.values.${theme}`)}
          </DropdownMenuRadioItem>
        )
      })}
    </DropdownMenuRadioGroup>
  )
}
