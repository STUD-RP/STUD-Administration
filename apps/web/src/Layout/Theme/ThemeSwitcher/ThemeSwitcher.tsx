import { useTheme } from "../theme.functions.ts"
import type { ThemeSwitcherUIProps } from "./ThemeSwitcherUI.tsx"
import { ThemeSwitcherUI } from "./ThemeSwitcherUI.tsx"

export interface ThemeSwitcherProps extends Pick<ThemeSwitcherUIProps, "className"> {}
export const ThemeSwitcher: React.FC<ThemeSwitcherProps> = (props) => {
  const { className } = props

  const { theme, onThemeChange } = useTheme()

  return <ThemeSwitcherUI theme={theme} onThemeChange={onThemeChange} className={className} />
}
