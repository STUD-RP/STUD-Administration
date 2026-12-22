import type { Timezone } from "@repo/models/I18n"
import { getTimezoneLabel, TIMEZONE_DEFAULT, TIMEZONES } from "@repo/models/I18n"
import { getTimeZone } from "@repo/utils/date"
import { expect, fn, waitFor, within } from "storybook/test"
import { preview } from "../../../.storybook/preview.tsx"
import type { TimezoneDialogProps } from "./TimezoneDialog.tsx"
import { TimezoneDialog as TimezoneDialogComponent } from "./TimezoneDialog.tsx"

const defaultProps: TimezoneDialogProps = {
  isOpen: true,
  onOpenChange: fn(),
  timezoneCurrent: TIMEZONE_DEFAULT,
  timezones: TIMEZONES,
  isTimezoneAutoDetected: false,
  onTimezoneChange: fn(),
}

const meta = preview.meta({
  title: "i18n/TimezoneDialog",
  component: TimezoneDialogComponent,
  args: {
    ...defaultProps,
  },
})
export default meta

export const TimezoneDialog = meta.story({})

TimezoneDialog.test(
  "should mark the current time zone as the selected one",
  async ({ canvasElement }) => {
    // Arrange - Given
    const dialog = within(
      await within(canvasElement.ownerDocument.body).findByRole("dialog", {
        name: "Fuseau horaire",
      }),
    )

    // Act - When
    const output = await dialog.findByRole("combobox", { name: "Fuseau horaire" })

    // Assert - Then
    const expected = getTimezoneLabel(TIMEZONE_DEFAULT)
    await expect(output).toHaveTextContent(expected)
  },
)

TimezoneDialog.test(
  "should narrow the time zones to those matching the search",
  async ({ canvasElement, userEvent }) => {
    // Arrange - Given
    const input = "Tokyo"
    const body = within(canvasElement.ownerDocument.body)
    await userEvent.click(await body.findByRole("combobox"))
    await body.findByRole("option", { name: "Europe/London" })

    // Act - When
    await userEvent.type(await body.findByPlaceholderText("Rechercher..."), input)

    // Assert - Then
    const expected = ["Asia/Tokyo"]
    await waitFor(async () => {
      const output = body.getAllByRole("option").map((option) => {
        return option.textContent
      })
      await expect(output).toEqual(expected)
    })
  },
)

TimezoneDialog.test(
  "should save the chosen time zone and turn automatic detection off",
  async ({ canvasElement, userEvent, args }) => {
    // Arrange - Given
    const timezone: Timezone = "America/New_York"
    const body = within(canvasElement.ownerDocument.body)
    await userEvent.click(await body.findByRole("combobox"))

    // Act - When
    await userEvent.click(await body.findByRole("option", { name: getTimezoneLabel(timezone) }))

    // Assert - Then
    const expected = { timezone, timezoneAutoDetected: false }
    await expect(args.onTimezoneChange).toHaveBeenCalledWith(expected)
  },
)

TimezoneDialog.test(
  "should not save when the current time zone is chosen again",
  async ({ canvasElement, userEvent, args }) => {
    // Arrange - Given
    const timezone = TIMEZONE_DEFAULT
    const body = within(canvasElement.ownerDocument.body)
    await userEvent.click(await body.findByRole("combobox"))

    // Act - When
    await userEvent.click(await body.findByRole("option", { name: getTimezoneLabel(timezone) }))

    // Assert - Then
    await expect(args.onTimezoneChange).not.toHaveBeenCalled()
  },
)

TimezoneDialog.test(
  "should save the time zone of the browser when automatic detection is turned on",
  async ({ canvasElement, userEvent, args }) => {
    // Arrange - Given
    const body = within(canvasElement.ownerDocument.body)
    const checkbox = await body.findByRole("checkbox", { name: "Fuseau horaire automatique" })

    // Act - When
    await userEvent.click(checkbox)

    // Assert - Then
    const expected = { timezone: getTimeZone(), timezoneAutoDetected: true }
    await expect(args.onTimezoneChange).toHaveBeenCalledWith(expected)
  },
)

export const AutoDetected = meta.story({
  args: {
    isTimezoneAutoDetected: true,
  },
})

AutoDetected.test(
  "should lock the time zone field while automatic detection is on",
  async ({ canvasElement }) => {
    // Arrange - Given
    const body = within(canvasElement.ownerDocument.body)

    // Act - When
    const output = await body.findByRole("combobox", { name: "Fuseau horaire" })

    // Assert - Then
    await expect(output).toBeDisabled()
    await expect(output).toHaveTextContent(getTimezoneLabel(TIMEZONE_DEFAULT))
    await expect(
      await body.findByRole("checkbox", { name: "Fuseau horaire automatique" }),
    ).toBeChecked()
  },
)

AutoDetected.test(
  "should keep the current time zone when automatic detection is turned off",
  async ({ canvasElement, userEvent, args }) => {
    // Arrange - Given
    const body = within(canvasElement.ownerDocument.body)
    const checkbox = await body.findByRole("checkbox", { name: "Fuseau horaire automatique" })

    // Act - When
    await userEvent.click(checkbox)

    // Assert - Then
    const expected = { timezone: TIMEZONE_DEFAULT, timezoneAutoDetected: false }
    await expect(args.onTimezoneChange).toHaveBeenCalledWith(expected)
  },
)

const TIMEZONE_NAMED_DIFFERENTLY: Timezone = "Asia/Kolkata"

export const CurrentNamedDifferently = meta.story({
  args: {
    timezoneCurrent: TIMEZONE_NAMED_DIFFERENTLY,
    timezones: ["Asia/Calcutta", "Europe/Paris"],
  },
})

CurrentNamedDifferently.test(
  "should mark the current time zone when the list names its zone differently",
  async ({ canvasElement, userEvent }) => {
    // Arrange - Given
    const body = within(canvasElement.ownerDocument.body)
    const combobox = await body.findByRole("combobox")

    // Act - When
    await userEvent.click(combobox)

    // Assert - Then
    const expected = getTimezoneLabel(TIMEZONE_NAMED_DIFFERENTLY)
    await expect(combobox).toHaveTextContent(expected)
    const option = await body.findByRole("option", { name: expected })
    await waitFor(async () => {
      await expect(option).toBeVisible()
    })
  },
)
