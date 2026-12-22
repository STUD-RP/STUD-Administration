import type { User } from "@repo/models/AuthUser"
import type { I18nLocale } from "@repo/models/I18n"
import { hasI18nLocale, I18N_LOCALE_LABELS, I18N_LOCALES } from "@repo/models/I18n"
import { VERSION } from "@repo/utils/configuration"
import { getInitials } from "@repo/utils/string"
import { ChevronsUpDown, Clock, Languages, LogOut, SunMoon, UserRound } from "lucide-react"
import { useTranslations } from "use-intl"
import { Button } from "../../../Design/Button/Button.tsx"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "../../../Design/DropdownMenu/DropdownMenu.tsx"
import { useBoolean } from "../../../Hook/useBoolean.ts"
import type { TimezoneDialogProps } from "../../../i18n/TimezoneDialog/TimezoneDialog.tsx"
import { TimezoneDialog } from "../../../i18n/TimezoneDialog/TimezoneDialog.tsx"
import type { ThemeState } from "../../Theme/theme.functions.ts"
import { ThemeMenuRadioGroup } from "../../Theme/ThemeMenuRadioGroup.tsx"

export interface SidebarNavUserUIProps extends ThemeState {
  user: Pick<User, "displayName" | "timezoneAutoDetected">
  i18nLocaleCurrent: I18nLocale
  onI18nLocaleChange: (i18nLocale: I18nLocale) => Promise<void>
  timezoneCurrent: TimezoneDialogProps["timezoneCurrent"]
  timezones: TimezoneDialogProps["timezones"]
  onTimezoneChange: TimezoneDialogProps["onTimezoneChange"]
  accountURL: string
  onSignOut: () => Promise<void>
}
export const SidebarNavUserUI: React.FC<SidebarNavUserUIProps> = (props) => {
  const {
    user,
    i18nLocaleCurrent,
    onI18nLocaleChange,
    timezoneCurrent,
    timezones,
    onTimezoneChange,
    theme,
    onThemeChange,
    accountURL,
    onSignOut,
  } = props

  const t = useTranslations()
  const {
    value: isTimezoneDialogOpen,
    setValue: setIsTimezoneDialogOpen,
    setTrue: openTimezoneDialog,
  } = useBoolean()

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            className="w-full justify-start rounded-xl p-2 data-open:bg-background-tint"
          >
            <span
              aria-hidden="true"
              className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-gray text-content-primary"
            >
              {getInitials(user.displayName)}
            </span>
            <span className="min-w-0 flex-1 truncate text-left text-content-primary">
              {user.displayName}
            </span>
            <ChevronsUpDown className="size-4.5 shrink-0 text-content-primary" />
          </Button>
        </DropdownMenuTrigger>

        <DropdownMenuContent side="top" sideOffset={8} className="min-w-56">
          <DropdownMenuSub>
            <DropdownMenuSubTrigger>
              <Languages />
              {t("i18n.language")}
            </DropdownMenuSubTrigger>

            <DropdownMenuSubContent>
              <DropdownMenuRadioGroup
                value={i18nLocaleCurrent}
                onValueChange={async (i18nLocale) => {
                  if (!hasI18nLocale(i18nLocale) || i18nLocale === i18nLocaleCurrent) {
                    return
                  }
                  await onI18nLocaleChange(i18nLocale)
                }}
              >
                {I18N_LOCALES.map((i18nLocale) => {
                  return (
                    <DropdownMenuRadioItem key={i18nLocale} value={i18nLocale}>
                      {I18N_LOCALE_LABELS[i18nLocale]}
                    </DropdownMenuRadioItem>
                  )
                })}
              </DropdownMenuRadioGroup>
            </DropdownMenuSubContent>
          </DropdownMenuSub>

          <DropdownMenuSub>
            <DropdownMenuSubTrigger>
              <SunMoon />
              {t("User.theme.label")}
            </DropdownMenuSubTrigger>

            <DropdownMenuSubContent>
              <ThemeMenuRadioGroup theme={theme} onThemeChange={onThemeChange} />
            </DropdownMenuSubContent>
          </DropdownMenuSub>

          <DropdownMenuItem onSelect={openTimezoneDialog}>
            <Clock />
            {t("User.timezone.label")}
          </DropdownMenuItem>

          <DropdownMenuItem asChild>
            <a href={accountURL} target="_blank">
              <UserRound />
              {t("User.account")}
            </a>
          </DropdownMenuItem>

          <DropdownMenuItem onSelect={onSignOut}>
            <LogOut />
            {t("actions.signOut")}
          </DropdownMenuItem>

          <DropdownMenuSeparator />

          <p className="px-2 py-1.5 text-xs text-content-secondary">{`v${VERSION}`}</p>
        </DropdownMenuContent>
      </DropdownMenu>

      <TimezoneDialog
        isOpen={isTimezoneDialogOpen}
        onOpenChange={setIsTimezoneDialogOpen}
        timezoneCurrent={timezoneCurrent}
        timezones={timezones}
        isTimezoneAutoDetected={user.timezoneAutoDetected}
        onTimezoneChange={onTimezoneChange}
      />
    </>
  )
}
