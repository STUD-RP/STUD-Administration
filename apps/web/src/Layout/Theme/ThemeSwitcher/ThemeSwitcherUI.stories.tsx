import type { Theme } from "@repo/models/AuthUser"
import { expect, fn, within } from "storybook/test"
import { preview } from "../../../../.storybook/preview.tsx"
import { ThemeSwitcherUI } from "./ThemeSwitcherUI.tsx"

const meta = preview.meta({
  title: "Layout/ThemeSwitcher",
  component: ThemeSwitcherUI,
  args: {
    theme: "system",
    onThemeChange: fn(),
  },
})
export default meta

export const ThemeSwitcher = meta.story({})

ThemeSwitcher.test(
  "should mark the current theme as checked",
  async ({ canvas, canvasElement, userEvent }) => {
    // Arrange - Given
    const body = within(canvasElement.ownerDocument.body)

    // Act - When
    await userEvent.click(await canvas.findByRole("button", { name: "Thème" }))

    // Assert - Then
    const expected = "Système"
    const output = await body.findByRole("menuitemradio", { checked: true })
    await expect(output).toHaveAccessibleName(expected)
  },
)

ThemeSwitcher.test(
  "should change the theme",
  async ({ canvas, canvasElement, userEvent, args }) => {
    // Arrange - Given
    const body = within(canvasElement.ownerDocument.body)
    await userEvent.click(await canvas.findByRole("button", { name: "Thème" }))

    // Act - When
    await userEvent.click(await body.findByRole("menuitemradio", { name: "Sombre" }))

    // Assert - Then
    const expected: Theme = "dark"
    await expect(args.onThemeChange).toHaveBeenCalledWith(expected)
  },
)

ThemeSwitcher.test(
  "should not change the theme when the current one is selected again",
  async ({ canvas, canvasElement, userEvent, args }) => {
    // Arrange - Given
    const body = within(canvasElement.ownerDocument.body)
    await userEvent.click(await canvas.findByRole("button", { name: "Thème" }))

    // Act - When
    await userEvent.click(await body.findByRole("menuitemradio", { name: "Système" }))

    // Assert - Then
    await expect(args.onThemeChange).not.toHaveBeenCalled()
  },
)
