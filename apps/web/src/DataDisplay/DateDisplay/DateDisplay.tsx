import { capitalize } from "@repo/utils/string"
import type { DateTimeFormatOptions } from "use-intl"
import { useFormatter } from "use-intl"

const DATE_DISPLAY_FORMAT_OPTIONS = {
  date: { day: "2-digit", month: "long", year: "numeric" },
  time: { hour: "2-digit", minute: "2-digit", hourCycle: "h23" },
  dateTime: {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  },
  dateShort: { day: "2-digit", month: "2-digit", year: "numeric" },
  dateShortMonth: { day: "2-digit", month: "short", year: "numeric" },
  dateTimeShortMonth: {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  },
  monthYear: { month: "long", year: "numeric" },
  month: { month: "long" },
} as const satisfies Record<string, DateTimeFormatOptions>

export type DateDisplayVariant = keyof typeof DATE_DISPLAY_FORMAT_OPTIONS

export interface DateDisplayProps {
  value?: string | Date | null
  variant?: DateDisplayVariant

  /**
   * The `time`, `monthYear` and `month` variants show no day, so they ignore it.
   */
  weekday?: DateTimeFormatOptions["weekday"]
}
export const DateDisplay: React.FC<DateDisplayProps> = (props) => {
  const { value, variant = "date", weekday } = props
  const format = useFormatter()

  const date = new Date(value ?? "")
  if (Number.isNaN(date.getTime())) {
    return ""
  }

  const hasDay = variant !== "time" && variant !== "monthYear" && variant !== "month"
  return capitalize(
    format.dateTime(date, {
      ...DATE_DISPLAY_FORMAT_OPTIONS[variant],
      weekday: hasDay ? weekday : undefined,
    }),
  )
}
