import type { CalendarDayRange } from "@repo/models/Entity"
import { CalendarDayZod } from "@repo/models/Entity"
import { useState } from "react"
import { expect, fn, within } from "storybook/test"
import { preview } from "../../../.storybook/preview.tsx"
import { FormDatePickerRange } from "./FormDatePicker.tsx"

const NOW_FIXED = new Date("2026-06-19T14:00:00.000Z")

interface FormDatePickerRangeExampleProps {
  onChange?: (calendarDayRange: CalendarDayRange) => void
}
const FormDatePickerRangeExample: React.FC<FormDatePickerRangeExampleProps> = (props) => {
  const { onChange } = props
  const [value, setValue] = useState<CalendarDayRange>([
    CalendarDayZod.parse("2026-06-01"),
    CalendarDayZod.parse("2026-06-30"),
  ])

  return (
    <div className="flex items-center gap-2">
      <FormDatePickerRange
        now={NOW_FIXED}
        value={value}
        onChange={async (calendarDayRange) => {
          setValue(calendarDayRange)
          onChange?.(calendarDayRange)
        }}
      />
    </div>
  )
}

const meta = preview.meta({
  title: "Design/Form/FormDatePickerRange",
  component: FormDatePickerRangeExample,
  args: { onChange: fn() },
})
export default meta

export const Range = meta.story({})
Range.test(
  "should emit the picked first day as a calendar day and keep the last day",
  async ({ canvas, canvasElement, userEvent, args }) => {
    // Arrange - Given
    const [firstDayTrigger] = await canvas.findAllByRole("button")
    await userEvent.click(firstDayTrigger as HTMLElement)
    const body = within(canvasElement.ownerDocument.body)
    const dayButton = await body.findByRole("button", { name: "15" })

    // Act - When
    await userEvent.click(dayButton)

    // Assert - Then
    const expected = ["2026-06-15", "2026-06-30"]
    await expect(args.onChange).toHaveBeenCalledTimes(1)
    await expect(args.onChange).toHaveBeenCalledWith(expected)
  },
)
