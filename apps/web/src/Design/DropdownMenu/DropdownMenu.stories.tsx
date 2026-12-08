import { expect, fn, within } from "storybook/test"
import { preview } from "../../../.storybook/preview.tsx"
import { Button } from "../Button/Button.tsx"
import { clickDropdownMenuSubItem } from "./clickDropdownMenuSubItem.ts"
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
} from "./DropdownMenu.tsx"

const meta = preview.meta({
  title: "Design/DropdownMenu",
  args: { onSelect: fn(), onValueChange: fn() },
})
export default meta

export const Items = meta.story({
  render: (args) => {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button>Open menu</Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem onSelect={args.onSelect}>Profile</DropdownMenuItem>
          <DropdownMenuItem variant="destructive">Sign out</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    )
  },
})
Items.test(
  "should select an item of the opened menu",
  async ({ canvas, canvasElement, userEvent, args }) => {
    // Arrange - Given
    const trigger = await canvas.findByRole("button", { name: "Open menu" })
    const body = within(canvasElement.ownerDocument.body)
    await userEvent.click(trigger)

    // Act - When
    await userEvent.click(await body.findByRole("menuitem", { name: "Profile" }))

    // Assert - Then
    await expect(args.onSelect).toHaveBeenCalled()
  },
)

export const RadioItems = meta.story({
  render: (args) => {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button>Language</Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuRadioGroup value="fr-FR" onValueChange={args.onValueChange}>
            <DropdownMenuRadioItem value="en-GB">English</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="fr-FR">Français</DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    )
  },
})
RadioItems.test(
  "should check the current value and select another one",
  async ({ canvas, canvasElement, userEvent, args }) => {
    // Arrange - Given
    const trigger = await canvas.findByRole("button", { name: "Language" })
    const body = within(canvasElement.ownerDocument.body)
    await userEvent.click(trigger)

    // Act - When
    const current = await body.findByRole("menuitemradio", { name: "Français" })
    await userEvent.click(await body.findByRole("menuitemradio", { name: "English" }))

    // Assert - Then
    await expect(current).toHaveAttribute("aria-checked", "true")
    await expect(args.onValueChange).toHaveBeenCalledWith("en-GB")
  },
)

export const SubMenu = meta.story({
  render: (args) => {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button>Open menu</Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuSub>
            <DropdownMenuSubTrigger>Language</DropdownMenuSubTrigger>
            <DropdownMenuSubContent>
              <DropdownMenuItem onSelect={args.onSelect}>English</DropdownMenuItem>
              <DropdownMenuItem>Français</DropdownMenuItem>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
          <DropdownMenuSeparator />
          <DropdownMenuItem>Sign out</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    )
  },
})
SubMenu.test(
  "should select an item of the opened submenu",
  async ({ canvas, canvasElement, userEvent, args }) => {
    // Arrange - Given
    const trigger = await canvas.findByRole("button", { name: "Open menu" })
    const body = within(canvasElement.ownerDocument.body)
    await userEvent.click(trigger)
    await userEvent.click(await body.findByRole("menuitem", { name: "Language" }))

    // Act - When
    await clickDropdownMenuSubItem({
      userEvent,
      item: await body.findByRole("menuitem", { name: "English" }),
    })

    // Assert - Then
    await expect(args.onSelect).toHaveBeenCalled()
  },
)
