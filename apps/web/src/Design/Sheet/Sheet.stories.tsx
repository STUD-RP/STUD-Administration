import { expect, waitFor, within } from "storybook/test"
import { preview } from "../../../.storybook/preview.tsx"
import { Button } from "../Button/Button.tsx"
import { Sheet as SheetComponent, SheetContent, SheetTitle, SheetTrigger } from "./Sheet.tsx"

const meta = preview.meta({
  title: "Design/Sheet",
})
export default meta

export const Sheet = meta.story({
  render: () => {
    return (
      <SheetComponent>
        <SheetTrigger asChild>
          <Button>Open sheet</Button>
        </SheetTrigger>

        <SheetContent aria-describedby={undefined}>
          <SheetTitle className="p-4">Sheet title</SheetTitle>
          <p className="px-4">Sheet body content</p>
        </SheetContent>
      </SheetComponent>
    )
  },
})
Sheet.test(
  "should open the sheet from its trigger",
  async ({ canvas, canvasElement, userEvent }) => {
    // Arrange - Given
    const trigger = await canvas.findByRole("button", { name: "Open sheet" })
    const body = within(canvasElement.ownerDocument.body)

    // Act - When
    await userEvent.click(trigger)

    // Assert - Then
    const dialog = await body.findByRole("dialog", { name: "Sheet title" })
    await waitFor(async () => {
      await expect(dialog).toBeVisible()
    })
  },
)
Sheet.test(
  "should close the sheet with the escape key",
  async ({ canvas, canvasElement, userEvent }) => {
    // Arrange - Given
    const body = within(canvasElement.ownerDocument.body)
    await userEvent.click(await canvas.findByRole("button", { name: "Open sheet" }))
    await body.findByRole("dialog", { name: "Sheet title" })

    // Act - When
    await userEvent.keyboard("{Escape}")

    // Assert - Then
    await waitFor(async () => {
      await expect(body.queryByRole("dialog")).toBeNull()
    })
  },
)
