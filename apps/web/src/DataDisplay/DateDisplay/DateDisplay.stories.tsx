import { expect } from "storybook/test"
import { preview } from "../../../.storybook/preview.tsx"
import { DateDisplay as DateDisplayComponent } from "./DateDisplay.tsx"

const meta = preview.meta({
  title: "DataDisplay/DateDisplay",
  component: DateDisplayComponent,
  args: { value: new Date("2026-06-13T10:30:00.000Z") },
})
export default meta

export const DateDisplay = meta.story({})
DateDisplay.test("should write the day, the month in full and the year", async ({ canvas }) => {
  // Assert - Then
  await expect(await canvas.findByText("13 juin 2026")).toBeVisible()
})

export const DateShortMonthWithWeekday = meta.story({
  args: { variant: "dateShortMonth", weekday: "long" },
})
DateShortMonthWithWeekday.test("should start with the capitalized weekday", async ({ canvas }) => {
  // Assert - Then
  await expect(await canvas.findByText("Samedi 13 juin 2026")).toBeVisible()
})

export const DateTime = meta.story({
  args: { variant: "dateTime" },
})

export const Invalid = meta.story({
  args: { value: "not a date" },
})
Invalid.test("should write nothing for an invalid date", async ({ canvasElement }) => {
  // Act - When
  const output = canvasElement.textContent

  // Assert - Then
  const expected = ""
  await expect(output).toBe(expected)
})
