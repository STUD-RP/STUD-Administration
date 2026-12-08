import { USER_THEO_MOCK } from "@repo/models/mock/AuthUser"
import { expect, fn, within } from "storybook/test"
import { preview } from "../../../../.storybook/preview.tsx"
import type { SidebarNavUserUIProps } from "./SidebarNavUserUI.tsx"
import { SidebarNavUserUI as SidebarNavUserUIComponent } from "./SidebarNavUserUI.tsx"

const defaultProps: SidebarNavUserUIProps = {
  user: USER_THEO_MOCK,
  i18nLocaleCurrent: "fr-FR",
  onI18nLocaleChange: fn(),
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
  "should change the language from the language submenu",
  async ({ canvas, canvasElement, userEvent, args }) => {
    // Arrange - Given
    const body = within(canvasElement.ownerDocument.body)
    await userEvent.click(await canvas.findByRole("button"))
    await userEvent.click(await body.findByRole("menuitem", { name: "Langue" }))

    // Act - When
    await userEvent.click(await body.findByRole("menuitemradio", { name: "English" }))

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
    await userEvent.click(await body.findByRole("menuitemradio", { name: "Français" }))

    // Assert - Then
    await expect(args.onI18nLocaleChange).not.toHaveBeenCalled()
  },
)
