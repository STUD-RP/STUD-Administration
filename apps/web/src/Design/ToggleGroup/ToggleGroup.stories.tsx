import { Ellipsis, WrapText } from "lucide-react"
import { expect, fn } from "storybook/test"
import { preview } from "../../../.storybook/preview.tsx"
import { ToggleGroup as ToggleGroupComponent } from "./ToggleGroup.tsx"

const meta = preview.meta({
  title: "Design/ToggleGroup",
  args: { onValueChange: fn() },
})
export default meta

export const ToggleGroup = meta.story({
  render: (args) => {
    return (
      <ToggleGroupComponent
        label="Texte trop long"
        value="truncate"
        onValueChange={args.onValueChange}
        options={[
          { value: "truncate", label: "Tronquer", icon: <Ellipsis className="size-4" /> },
          { value: "wrap", label: "Renvoyer à la ligne", icon: <WrapText className="size-4" /> },
        ]}
      />
    )
  },
})
ToggleGroup.test(
  "should press the current option and select another one",
  async ({ canvas, userEvent, args }) => {
    // Arrange - Given
    const current = await canvas.findByRole("button", { name: "Tronquer" })
    const other = await canvas.findByRole("button", { name: "Renvoyer à la ligne" })

    // Act - When
    await userEvent.click(other)

    // Assert - Then
    await expect(current).toHaveAttribute("aria-pressed", "true")
    await expect(args.onValueChange).toHaveBeenCalledWith("wrap")
  },
)
