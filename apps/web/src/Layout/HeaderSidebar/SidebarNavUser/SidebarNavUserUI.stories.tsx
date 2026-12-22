import type { Theme } from "@repo/models/AuthUser"
import { THEME_DEFAULT } from "@repo/models/AuthUser"
import type { Timezone } from "@repo/models/I18n"
import { getTimezoneLabel, TIMEZONE_DEFAULT, TIMEZONES } from "@repo/models/I18n"
import { USER_THEO_MOCK } from "@repo/models/mock/AuthUser"
import { expect, fn, within } from "storybook/test"
import { preview } from "../../../../.storybook/preview.tsx"
import { clickDropdownMenuSubItem } from "../../../Design/DropdownMenu/clickDropdownMenuSubItem.ts"
import type { SidebarNavUserUIProps } from "./SidebarNavUserUI.tsx"
import { SidebarNavUserUI as SidebarNavUserUIComponent } from "./SidebarNavUserUI.tsx"

const ACCOUNT_URL = "https://account.example.com"

const defaultProps: SidebarNavUserUIProps = {
  user: { ...USER_THEO_MOCK, timezoneAutoDetected: false },
  i18nLocaleCurrent: "fr-FR",
  onI18nLocaleChange: fn(),
  timezoneCurrent: TIMEZONE_DEFAULT,
  timezones: TIMEZONES,
  onTimezoneChange: fn(),
  theme: THEME_DEFAULT,
  onThemeChange: fn(),
  accountURL: ACCOUNT_URL,
  onSignOut: fn(),
}

const meta = preview.meta({
  title: "Layout/SidebarNavUser",
  component: SidebarNavUserUIComponent,
  args: {
    ...defaultProps,
  },
  decorators: [
    (Story) => {
      return (
        <div className="flex min-h-60 w-72 flex-col justify-end bg-white p-2">
          <Story />
        </div>
      )
    },
  ],
})
export default meta

export const SidebarNavUser = meta.story({})

SidebarNavUser.test("should display the name of the authenticated user", async ({ canvas }) => {
  // Arrange - Given
  const name = USER_THEO_MOCK.displayName

  // Act - When
  const output = await canvas.findByRole("button", { name })

  // Assert - Then
  await expect(output).toBeVisible()
})

SidebarNavUser.test(
  "should sign out from the user menu",
  async ({ canvas, canvasElement, userEvent, args }) => {
    // Arrange - Given
    const body = within(canvasElement.ownerDocument.body)
    await userEvent.click(await canvas.findByRole("button"))

    // Act - When
    await userEvent.click(await body.findByRole("menuitem", { name: "Se déconnecter" }))

    // Assert - Then
    await expect(args.onSignOut).toHaveBeenCalled()
  },
)

SidebarNavUser.test(
  "should link to the account of the user, where they change their password",
  async ({ canvas, canvasElement, userEvent }) => {
    // Arrange - Given
    const body = within(canvasElement.ownerDocument.body)
    await userEvent.click(await canvas.findByRole("button"))

    // Act - When
    const output = await body.findByRole("menuitem", { name: "Mon compte" })

    // Assert - Then
    const expected = ACCOUNT_URL
    await expect(output).toHaveAttribute("href", expected)
  },
)

SidebarNavUser.test(
  "should change the language from the language submenu",
  async ({ canvas, canvasElement, userEvent, args }) => {
    // Arrange - Given
    const body = within(canvasElement.ownerDocument.body)
    await userEvent.click(await canvas.findByRole("button"))
    await userEvent.click(await body.findByRole("menuitem", { name: "Langue" }))

    // Act - When
    await clickDropdownMenuSubItem({
      userEvent,
      item: await body.findByRole("menuitemradio", { name: "English" }),
    })

    // Assert - Then
    const expected = "en-GB"
    await expect(args.onI18nLocaleChange).toHaveBeenCalledWith(expected)
  },
)

SidebarNavUser.test(
  "should not change the language when the current one is selected again",
  async ({ canvas, canvasElement, userEvent, args }) => {
    // Arrange - Given
    const body = within(canvasElement.ownerDocument.body)
    await userEvent.click(await canvas.findByRole("button"))
    await userEvent.click(await body.findByRole("menuitem", { name: "Langue" }))

    // Act - When
    await clickDropdownMenuSubItem({
      userEvent,
      item: await body.findByRole("menuitemradio", { name: "Français" }),
    })

    // Assert - Then
    await expect(args.onI18nLocaleChange).not.toHaveBeenCalled()
  },
)

SidebarNavUser.test(
  "should change the theme from the theme submenu",
  async ({ canvas, canvasElement, userEvent, args }) => {
    // Arrange - Given
    const body = within(canvasElement.ownerDocument.body)
    await userEvent.click(await canvas.findByRole("button"))
    await userEvent.click(await body.findByRole("menuitem", { name: "Thème" }))

    // Act - When
    await clickDropdownMenuSubItem({
      userEvent,
      item: await body.findByRole("menuitemradio", { name: "Sombre" }),
    })

    // Assert - Then
    const expected: Theme = "dark"
    await expect(args.onThemeChange).toHaveBeenCalledWith(expected)
  },
)

SidebarNavUser.test(
  "should mark the current time zone in the time zone dialog of the user menu",
  async ({ canvas, canvasElement, userEvent }) => {
    // Arrange - Given
    const body = within(canvasElement.ownerDocument.body)
    await userEvent.click(await canvas.findByRole("button"))

    // Act - When
    await userEvent.click(await body.findByRole("menuitem", { name: "Fuseau horaire" }))

    // Assert - Then
    const expected = getTimezoneLabel(TIMEZONE_DEFAULT)
    const dialog = within(await body.findByRole("dialog", { name: "Fuseau horaire" }))
    await expect(await dialog.findByRole("combobox")).toHaveAccessibleName(expected)
  },
)

SidebarNavUser.test(
  "should change the time zone from the user menu",
  async ({ canvas, canvasElement, userEvent, args }) => {
    // Arrange - Given
    const timezone: Timezone = "America/New_York"
    const body = within(canvasElement.ownerDocument.body)
    await userEvent.click(await canvas.findByRole("button"))
    await userEvent.click(await body.findByRole("menuitem", { name: "Fuseau horaire" }))
    const dialog = within(await body.findByRole("dialog", { name: "Fuseau horaire" }))
    await userEvent.click(await dialog.findByRole("combobox"))

    // Act - When
    await userEvent.click(await body.findByRole("option", { name: getTimezoneLabel(timezone) }))

    // Assert - Then
    const expected = { timezone, timezoneAutoDetected: false }
    await expect(args.onTimezoneChange).toHaveBeenCalledWith(expected)
  },
)

export const TimezoneAutoDetected = meta.story({
  args: {
    user: { ...USER_THEO_MOCK, timezoneAutoDetected: true },
  },
})

TimezoneAutoDetected.test(
  "should lock the time zone of a user whose time zone is detected automatically",
  async ({ canvas, canvasElement, userEvent }) => {
    // Arrange - Given
    const body = within(canvasElement.ownerDocument.body)
    await userEvent.click(await canvas.findByRole("button"))

    // Act - When
    await userEvent.click(await body.findByRole("menuitem", { name: "Fuseau horaire" }))

    // Assert - Then
    const dialog = within(await body.findByRole("dialog", { name: "Fuseau horaire" }))
    await expect(await dialog.findByRole("combobox")).toBeDisabled()
    await expect(
      await dialog.findByRole("checkbox", { name: "Fuseau horaire automatique" }),
    ).toBeChecked()
  },
)
