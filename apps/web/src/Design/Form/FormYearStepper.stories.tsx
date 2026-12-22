import { expect, fn } from "storybook/test"
import { preview } from "../../../.storybook/preview.tsx"
import { FormYearStepper } from "./FormYearStepper.tsx"

const YEAR = 2026
const NEXT_YEAR_LABEL = "Année suivante"

const meta = preview.meta({
  title: "Design/Form/FormYearStepper",
  component: FormYearStepper,
  args: { year: YEAR, yearMaximum: YEAR + 1, onYearChange: fn() },
  decorators: [
    (Story) => {
      return (
        <div className="flex">
          <Story />
        </div>
      )
    },
  ],
})
export default meta

export const Year = meta.story({})

Year.test("should go to the previous year", async ({ canvas, userEvent, args }) => {
  // Arrange - Given
  const button = await canvas.findByRole("button", { name: "Année précédente" })

  // Act - When
  await userEvent.click(button)

  // Assert - Then
  const expected = YEAR - 1
  await expect(args.onYearChange).toHaveBeenCalledWith(expected)
})

Year.test("should go to the next year", async ({ canvas, userEvent, args }) => {
  // Arrange - Given
  const button = await canvas.findByRole("button", { name: NEXT_YEAR_LABEL })

  // Act - When
  await userEvent.click(button)

  // Assert - Then
  const expected = YEAR + 1
  await expect(args.onYearChange).toHaveBeenCalledWith(expected)
})

export const LastYear = meta.story({ args: { yearMaximum: YEAR } })

LastYear.test("should not go after the last year", async ({ canvas }) => {
  // Arrange - Given
  const name = NEXT_YEAR_LABEL

  // Act - When
  const output = await canvas.findByRole("button", { name })

  // Assert - Then
  await expect(output).toBeDisabled()
})
