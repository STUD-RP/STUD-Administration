import { CalendarDayZod } from "@repo/models/Entity"
import { getCalendarDayFromDate, getTimeZone } from "@repo/utils/date"
import { useState } from "react"
import { expect, fn, within } from "storybook/test"
import { IntlProvider, useLocale } from "use-intl"
import { preview } from "../../../.storybook/preview.tsx"
import { FormDatePicker, getDatePickerDate } from "./FormDatePicker.tsx"

const INITIAL_DATE = new Date("2026-06-13T10:30:00.000Z")
const NOW_FIXED = new Date("2026-06-30T12:00:00.000Z")

const SAVED_TIMEZONE_ALREADY_TOMORROW = {
  timezone: "Pacific/Kiritimati",
  todayCalendarDay: CalendarDayZod.parse("2026-07-01"),
  todayLabel: "01",
  monthShown: "Juillet 2026",
  nextMonthShown: "Août 2026",
} as const
const SAVED_TIMEZONE_STILL_TODAY = {
  timezone: "Pacific/Pago_Pago",
  todayCalendarDay: CalendarDayZod.parse("2026-06-30"),
  todayLabel: "30",
  monthShown: "Juin 2026",
  nextMonthShown: "Juillet 2026",
} as const

const BROWSER_TODAY_CALENDAR_DAY = getCalendarDayFromDate({
  date: NOW_FIXED,
  timezone: getTimeZone(),
})
const SAVED_TIMEZONE_ON_ANOTHER_DAY_THAN_THE_BROWSER =
  BROWSER_TODAY_CALENDAR_DAY === SAVED_TIMEZONE_ALREADY_TOMORROW.todayCalendarDay
    ? SAVED_TIMEZONE_STILL_TODAY
    : SAVED_TIMEZONE_ALREADY_TOMORROW

interface SavedTimezoneProviderProps extends React.PropsWithChildren {}
const SavedTimezoneProvider: React.FC<SavedTimezoneProviderProps> = (props) => {
  const { children } = props
  const i18nLocale = useLocale()

  return (
    <IntlProvider
      locale={i18nLocale}
      timeZone={SAVED_TIMEZONE_ON_ANOTHER_DAY_THAN_THE_BROWSER.timezone}
    >
      {children}
    </IntlProvider>
  )
}

interface FormDatePickerExampleProps {
  initialValue?: Date | null
  onChange?: (date: Date | null) => void
}
const FormDatePickerExample: React.FC<FormDatePickerExampleProps> = (props) => {
  const { initialValue = null, onChange } = props
  const [value, setValue] = useState<Date | null>(initialValue)

  return (
    <div className="w-72">
      <FormDatePicker
        now={NOW_FIXED}
        value={value}
        onChange={(date) => {
          setValue(date)
          onChange?.(date)
        }}
      />
    </div>
  )
}

const meta = preview.meta({
  title: "Design/Form/FormDatePicker",
  component: FormDatePicker,
  decorators: [
    (Story) => {
      return (
        <SavedTimezoneProvider>
          <Story />
        </SavedTimezoneProvider>
      )
    },
  ],
})
export default meta

export const Default = meta.story({
  render: () => {
    return <FormDatePickerExample />
  },
})
Default.test(
  "should mark as the current date today in the saved time zone, even when the browser is on another day",
  async ({ canvas, canvasElement, userEvent }) => {
    // Arrange - Given
    const trigger = await canvas.findByRole("button")
    const body = within(canvasElement.ownerDocument.body)

    // Act - When
    await userEvent.click(trigger)

    // Assert - Then
    const expected = SAVED_TIMEZONE_ON_ANOTHER_DAY_THAN_THE_BROWSER.todayLabel
    const today = await body.findByRole("button", { current: "date" })
    await expect(today).toHaveAccessibleName(expected)
  },
)
Default.test(
  "should open on the month of today in the saved time zone and move to the next one",
  async ({ canvas, canvasElement, userEvent }) => {
    // Arrange - Given
    const trigger = await canvas.findByRole("button")
    const body = within(canvasElement.ownerDocument.body)
    await userEvent.click(trigger)
    const monthShown = await body.findByRole("button", {
      name: SAVED_TIMEZONE_ON_ANOTHER_DAY_THAN_THE_BROWSER.monthShown,
    })

    // Act - When
    await userEvent.click(await body.findByRole("button", { name: "Mois suivant" }))

    // Assert - Then
    const expected = SAVED_TIMEZONE_ON_ANOTHER_DAY_THAN_THE_BROWSER.nextMonthShown
    await expect(monthShown).toHaveAccessibleName(expected)
  },
)
Default.test(
  "should open without showing the tooltip of an arrow",
  async ({ canvas, canvasElement, userEvent }) => {
    // Arrange - Given
    const trigger = await canvas.findByRole("button")
    const body = within(canvasElement.ownerDocument.body)

    // Act - When
    await userEvent.click(trigger)

    // Assert - Then
    await expect(await body.findByRole("dialog")).toBeVisible()
    await expect(trigger).toHaveFocus()
    await expect(body.queryByRole("tooltip")).toBeNull()
  },
)
Default.test(
  "should name the arrows after the decade they step through in the year view",
  async ({ canvas, canvasElement, userEvent }) => {
    // Arrange - Given
    const body = within(canvasElement.ownerDocument.body)
    await userEvent.click(await canvas.findByRole("button"))
    await userEvent.click(
      await body.findByRole("button", {
        name: SAVED_TIMEZONE_ON_ANOTHER_DAY_THAN_THE_BROWSER.monthShown,
      }),
    )
    await userEvent.click(await body.findByRole("button", { name: "2026" }))
    const nextDecade = await body.findByRole("button", { name: "Décennie suivante" })

    // Act - When
    await userEvent.hover(nextDecade)

    // Assert - Then
    const expected = "Décennie suivante"
    await expect(await body.findByRole("tooltip")).toHaveTextContent(expected)
    await expect(body.getByRole("button", { name: "Décennie précédente" })).toBeVisible()
  },
)

export const TodayShortcut = meta.story({
  args: { onChange: fn() },
  render: (args) => {
    return <FormDatePickerExample onChange={args.onChange} />
  },
})
TodayShortcut.test(
  "should emit today in the saved time zone, at local midnight, exactly once",
  async ({ canvas, canvasElement, userEvent, args }) => {
    // Arrange - Given
    const trigger = await canvas.findByRole("button")
    await userEvent.click(trigger)
    const body = within(canvasElement.ownerDocument.body)
    const todayButton = await body.findByRole("button", { name: "Aujourd'hui" })

    // Act - When
    await userEvent.click(todayButton)

    // Assert - Then
    const expected = getDatePickerDate(
      SAVED_TIMEZONE_ON_ANOTHER_DAY_THAN_THE_BROWSER.todayCalendarDay,
    )
    await expect(args.onChange).toHaveBeenCalledTimes(1)
    await expect(args.onChange).toHaveBeenCalledWith(expected)
  },
)

export const WithValue = meta.story({
  args: { onChange: fn() },
  render: (args) => {
    return <FormDatePickerExample initialValue={INITIAL_DATE} onChange={args.onChange} />
  },
})
WithValue.test(
  "should clear the selected date",
  async ({ canvas, canvasElement, userEvent, args }) => {
    // Arrange - Given
    const trigger = await canvas.findByRole("button")
    await userEvent.click(trigger)
    const body = within(canvasElement.ownerDocument.body)

    // Act - When
    await userEvent.click(await body.findByRole("button", { name: "Effacer" }))

    // Assert - Then
    await expect(args.onChange).toHaveBeenCalledWith(null)
  },
)
