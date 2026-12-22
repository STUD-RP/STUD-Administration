import type { CalendarDayRange } from "@repo/models/Entity"
import type { CalendarDay } from "@repo/utils/date"
import {
  createUTCDate,
  getCalendarDayFromDate,
  getCalendarDayStartDate,
  getTimeZone,
  MONTHS_PER_YEAR,
  WEEKDAYS,
} from "@repo/utils/date"
import { capitalize } from "@repo/utils/string"
import { Calendar, ChevronLeft, ChevronRight } from "lucide-react"
import { useState } from "react"
import { useFormatter, useNow, useTimeZone, useTranslations } from "use-intl"
import { classNames } from "../../configuration.ts"
import { useBoolean } from "../../Hook/useBoolean.ts"
import { Button } from "../Button/Button.tsx"
import { getDaysInMonth, getFirstDayOfMonth } from "../Calendar/Calendar.ts"
import { Popover, PopoverContent, PopoverTrigger } from "../Popover/Popover.tsx"
import { TooltipHelper } from "../Tooltip/Tooltip.tsx"

/** The date picker reads and writes the days of local midnights in the browser. */
export const getDatePickerDate = (calendarDay: CalendarDay): Date => {
  return getCalendarDayStartDate({ calendarDay, timezone: getTimeZone() })
}

export const getDatePickerCalendarDay = (date: Date): CalendarDay => {
  return getCalendarDayFromDate({ date, timezone: getTimeZone() })
}

const YEARS_PER_DECADE = 10
const DAY_VIEW_DAYS_COUNT = 42
const MONDAY_REFERENCE = { year: 2024, monthIndex: 0, day: 1 } as const

const MONTH_INDEXES = Array.from({ length: MONTHS_PER_YEAR }, (_, monthIndex) => {
  return monthIndex
})

const getDecadeFirstYear = (year: number): number => {
  return Math.floor(year / YEARS_PER_DECADE) * YEARS_PER_DECADE
}

type DatePickerView = "day" | "month" | "year"

interface DatePickerMonth {
  year: number
  monthIndex: number
}

const getDatePickerMonth = (date: Date): DatePickerMonth => {
  return { year: date.getFullYear(), monthIndex: date.getMonth() }
}

const getPreviousMonth = (month: DatePickerMonth): DatePickerMonth => {
  return month.monthIndex === 0
    ? { year: month.year - 1, monthIndex: MONTHS_PER_YEAR - 1 }
    : { year: month.year, monthIndex: month.monthIndex - 1 }
}

const getNextMonth = (month: DatePickerMonth): DatePickerMonth => {
  return month.monthIndex === MONTHS_PER_YEAR - 1
    ? { year: month.year + 1, monthIndex: 0 }
    : { year: month.year, monthIndex: month.monthIndex + 1 }
}

interface DatePickerDay extends DatePickerMonth {
  day: number
  isCurrentMonth: boolean
}

const getDayViewDays = (month: DatePickerMonth): DatePickerDay[] => {
  const previousMonth = getPreviousMonth(month)
  const nextMonth = getNextMonth(month)
  const previousMonthDaysCount = getDaysInMonth(previousMonth.year, previousMonth.monthIndex)
  const previousMonthDaysShown = getFirstDayOfMonth(month.year, month.monthIndex)
  const monthDaysCount = getDaysInMonth(month.year, month.monthIndex)
  const nextMonthDaysShown = DAY_VIEW_DAYS_COUNT - previousMonthDaysShown - monthDaysCount

  return [
    ...Array.from({ length: previousMonthDaysShown }, (_, index) => {
      return {
        ...previousMonth,
        day: previousMonthDaysCount - previousMonthDaysShown + index + 1,
        isCurrentMonth: false,
      }
    }),
    ...Array.from({ length: monthDaysCount }, (_, index) => {
      return { ...month, day: index + 1, isCurrentMonth: true }
    }),
    ...Array.from({ length: nextMonthDaysShown }, (_, index) => {
      return { ...nextMonth, day: index + 1, isCurrentMonth: false }
    }),
  ]
}

interface DatePickerDayViewProps {
  month: DatePickerMonth
  value: Date | null
  todayCalendarDay: CalendarDay
  onSelect: (date: Date) => void
}
const DatePickerDayView: React.FC<DatePickerDayViewProps> = (props) => {
  const { month, value, todayCalendarDay, onSelect } = props
  const format = useFormatter()

  const selectedDay = value == null ? null : getDatePickerCalendarDay(value)

  return (
    <div>
      <div className="mb-2 grid grid-cols-7 gap-1 text-center text-sm">
        {WEEKDAYS.map((weekday, index) => {
          return (
            <div key={weekday} className="font-medium text-content-secondary">
              {format.dateTime(
                createUTCDate({ ...MONDAY_REFERENCE, day: MONDAY_REFERENCE.day + index }),
                { weekday: "short", timeZone: "UTC" },
              )}
            </div>
          )
        })}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {getDayViewDays(month).map((day) => {
          const date = new Date(day.year, day.monthIndex, day.day)
          const calendarDay = getDatePickerCalendarDay(date)
          const isSelected = calendarDay === selectedDay
          const isToday = calendarDay === todayCalendarDay

          return (
            <button
              key={calendarDay}
              type="button"
              onClick={() => {
                onSelect(date)
              }}
              aria-current={isToday ? "date" : undefined}
              aria-pressed={isSelected}
              className={classNames(
                "flex size-8 items-center justify-center rounded-full text-sm transition duration-200",
                {
                  "text-content-secondary hover:bg-background-gray":
                    !day.isCurrentMonth && !isSelected,
                  "text-content-body hover:bg-background-gray": day.isCurrentMonth && !isSelected,
                  "ring-1 ring-primary ring-inset": isToday && !isSelected,
                  "bg-primary text-white hover:opacity-90": isSelected,
                },
              )}
            >
              {day.day.toString().padStart(2, "0")}
            </button>
          )
        })}
      </div>
    </div>
  )
}

interface DatePickerMonthViewProps {
  year: number
  value: Date | null
  onSelect: (monthIndex: number) => void
}
const DatePickerMonthView: React.FC<DatePickerMonthViewProps> = (props) => {
  const { year, value, onSelect } = props
  const format = useFormatter()

  return (
    <div className="grid grid-cols-4 gap-2">
      {MONTH_INDEXES.map((monthIndex) => {
        const isSelected =
          value != null && value.getMonth() === monthIndex && value.getFullYear() === year

        return (
          <button
            key={monthIndex}
            type="button"
            onClick={() => {
              onSelect(monthIndex)
            }}
            aria-pressed={isSelected}
            className={classNames("rounded px-1 py-2 text-sm transition duration-200", {
              "bg-primary text-white": isSelected,
              "text-content-body hover:bg-background-gray": !isSelected,
            })}
          >
            {format.dateTime(createUTCDate({ year, monthIndex, day: 1 }), {
              month: "short",
              timeZone: "UTC",
            })}
          </button>
        )
      })}
    </div>
  )
}

interface DatePickerYearViewProps {
  decadeFirstYear: number
  value: Date | null
  onSelect: (year: number) => void
}
const DatePickerYearView: React.FC<DatePickerYearViewProps> = (props) => {
  const { decadeFirstYear, value, onSelect } = props

  const yearsBeforeDecade = 1
  const yearsAfterDecade = 1
  const years = Array.from(
    { length: yearsBeforeDecade + YEARS_PER_DECADE + yearsAfterDecade },
    (_, index) => {
      return decadeFirstYear - yearsBeforeDecade + index
    },
  )

  return (
    <div className="grid grid-cols-4 gap-2">
      {years.map((year) => {
        const isSelected = value != null && value.getFullYear() === year
        const isInDecade = year >= decadeFirstYear && year < decadeFirstYear + YEARS_PER_DECADE

        return (
          <button
            key={year}
            type="button"
            onClick={() => {
              onSelect(year)
            }}
            aria-pressed={isSelected}
            className={classNames("rounded px-1 py-2 text-sm transition duration-200", {
              "text-content-secondary hover:bg-background-gray": !isInDecade && !isSelected,
              "text-content-body hover:bg-background-gray": isInDecade && !isSelected,
              "bg-primary text-white": isSelected,
            })}
          >
            {year}
          </button>
        )
      })}
    </div>
  )
}

export interface FormDatePickerProps {
  value?: Date | null
  onChange?: (date: Date | null) => void | Promise<void>
  placeholder?: string
  now?: Date
  id?: string
  className?: string
  triggerClassName?: string
  isCompactOnMobile?: boolean
}
export const FormDatePicker: React.FC<FormDatePickerProps> = (props) => {
  const t = useTranslations()
  const format = useFormatter()
  const defaultNow = useNow()
  const {
    value = null,
    onChange,
    placeholder = t("date.select"),
    now = defaultNow,
    id,
    className,
    triggerClassName,
    isCompactOnMobile = false,
  } = props

  const savedTimezone = useTimeZone() ?? getTimeZone()
  const todayCalendarDay = getCalendarDayFromDate({ date: now, timezone: savedTimezone })
  const today = getDatePickerDate(todayCalendarDay)

  const { value: open, setValue: setOpen, setFalse: closeDropdown } = useBoolean()
  const [view, setView] = useState<DatePickerView>("day")
  const [month, setMonth] = useState(getDatePickerMonth(value ?? today))
  const [decadeFirstYear, setDecadeFirstYear] = useState(getDecadeFirstYear(month.year))
  const valueTime = value?.getTime() ?? null
  const [lastSyncedValueTime, setLastSyncedValueTime] = useState(valueTime)

  if (valueTime !== lastSyncedValueTime) {
    setLastSyncedValueTime(valueTime)
    if (value != null) {
      setMonth(getDatePickerMonth(value))
    }
  }

  const handleDateSelect = async (date: Date): Promise<void> => {
    closeDropdown()
    await onChange?.(date)
  }

  const handleClear = async (): Promise<void> => {
    closeDropdown()
    await onChange?.(null)
  }

  const handleToday = async (): Promise<void> => {
    setMonth(getDatePickerMonth(today))
    await handleDateSelect(today)
  }

  const handlePrevious = (): void => {
    if (view === "day") {
      setMonth(getPreviousMonth)
    } else if (view === "month") {
      setMonth((previousMonth) => {
        return { ...previousMonth, year: previousMonth.year - 1 }
      })
    } else {
      setDecadeFirstYear((previousDecadeFirstYear) => {
        return previousDecadeFirstYear - YEARS_PER_DECADE
      })
    }
  }

  const handleNext = (): void => {
    if (view === "day") {
      setMonth(getNextMonth)
    } else if (view === "month") {
      setMonth((previousMonth) => {
        return { ...previousMonth, year: previousMonth.year + 1 }
      })
    } else {
      setDecadeFirstYear((previousDecadeFirstYear) => {
        return previousDecadeFirstYear + YEARS_PER_DECADE
      })
    }
  }

  const handleHeaderClick = (): void => {
    if (view === "day") {
      setView("month")
    } else if (view === "month") {
      setView("year")
      setDecadeFirstYear(getDecadeFirstYear(month.year))
    }
  }

  const formatValue = (date: Date, monthFormat: "short" | "long"): string => {
    return format.dateTime(date, {
      day: "2-digit",
      month: monthFormat,
      year: "numeric",
      timeZone: getTimeZone(),
    })
  }

  const headerLabels = {
    day: capitalize(
      format.dateTime(createUTCDate({ ...month, day: 1 }), {
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      }),
    ),
    month: String(month.year),
    year: `${decadeFirstYear}-${decadeFirstYear + YEARS_PER_DECADE - 1}`,
  } as const satisfies Record<DatePickerView, string>

  const navigationLabels = {
    day: { previous: t("date.previousMonth"), next: t("date.nextMonth") },
    month: { previous: t("date.previousYear"), next: t("date.nextYear") },
    year: { previous: t("date.previousDecade"), next: t("date.nextDecade") },
  }[view]

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <div className={classNames("w-full", className)}>
        <PopoverTrigger asChild>
          <Button
            id={id}
            type="button"
            variant="ghost"
            className={classNames(
              "h-auto min-h-10 w-full justify-start border-2 border-primary px-1 font-normal text-primary hover:bg-primary hover:text-white sm:px-3",
              triggerClassName,
            )}
          >
            {value == null ? (
              <>
                <Calendar />
                {placeholder}
              </>
            ) : isCompactOnMobile ? (
              <>
                <span className="sm:hidden">{formatValue(value, "short")}</span>
                <span className="hidden sm:inline">{formatValue(value, "long")}</span>
              </>
            ) : (
              formatValue(value, "long")
            )}
          </Button>
        </PopoverTrigger>

        <PopoverContent
          align="start"
          aria-label={t("date.select")}
          className="w-72 border border-border-default bg-white p-0 shadow-lg ring-0"
        >
          <div className="p-3">
            <div className="mb-4 flex items-center justify-between">
              <TooltipHelper label={navigationLabels.previous}>
                <button
                  type="button"
                  aria-label={navigationLabels.previous}
                  onClick={handlePrevious}
                  className="rounded-full p-1 transition duration-200 hover:bg-background-gray"
                >
                  <ChevronLeft className="size-5 text-content-secondary" />
                </button>
              </TooltipHelper>

              <button
                type="button"
                onClick={handleHeaderClick}
                className="rounded-md px-3 py-1 font-medium text-content-body transition duration-200 hover:bg-background-gray"
              >
                {headerLabels[view]}
              </button>

              <TooltipHelper label={navigationLabels.next}>
                <button
                  type="button"
                  aria-label={navigationLabels.next}
                  onClick={handleNext}
                  className="rounded-full p-1 transition duration-200 hover:bg-background-gray"
                >
                  <ChevronRight className="size-5 text-content-secondary" />
                </button>
              </TooltipHelper>
            </div>

            {view === "day" ? (
              <DatePickerDayView
                month={month}
                value={value}
                todayCalendarDay={todayCalendarDay}
                onSelect={handleDateSelect}
              />
            ) : (
              <></>
            )}
            {view === "month" ? (
              <DatePickerMonthView
                year={month.year}
                value={value}
                onSelect={(monthIndex) => {
                  setMonth((previousMonth) => {
                    return { ...previousMonth, monthIndex }
                  })
                  setView("day")
                }}
              />
            ) : (
              <></>
            )}
            {view === "year" ? (
              <DatePickerYearView
                decadeFirstYear={decadeFirstYear}
                value={value}
                onSelect={(year) => {
                  setMonth((previousMonth) => {
                    return { ...previousMonth, year }
                  })
                  setView("month")
                }}
              />
            ) : (
              <></>
            )}

            <div className="mt-4 flex justify-between gap-2">
              <Button variant="subtle" type="button" onClick={handleToday}>
                {t("date.today")}
              </Button>
              <Button variant="subtle" type="button" onClick={handleClear} disabled={value == null}>
                {t("actions.clear")}
              </Button>
              <Button type="button" onClick={closeDropdown} disabled={value == null}>
                {t("actions.validate")}
              </Button>
            </div>
          </div>
        </PopoverContent>
      </div>
    </Popover>
  )
}

export interface FormDatePickerRangeProps {
  value: CalendarDayRange
  onChange: (calendarDayRange: CalendarDayRange) => Promise<void>
  now?: Date
}
export const FormDatePickerRange: React.FC<FormDatePickerRangeProps> = (props) => {
  const { value, onChange, now } = props
  const [firstDay, lastDay] = value
  const t = useTranslations()

  return (
    <>
      <FormDatePicker
        now={now}
        value={firstDay == null ? null : getDatePickerDate(firstDay)}
        onChange={async (date) => {
          await onChange([date == null ? null : getDatePickerCalendarDay(date), lastDay])
        }}
        className="w-auto sm:min-w-31.25"
        triggerClassName={classNames("justify-center whitespace-nowrap", {
          "bg-primary text-white": firstDay != null,
        })}
        isCompactOnMobile
        placeholder={t("actions.start")}
      />

      <span>-</span>

      <FormDatePicker
        now={now}
        value={lastDay == null ? null : getDatePickerDate(lastDay)}
        onChange={async (date) => {
          await onChange([firstDay, date == null ? null : getDatePickerCalendarDay(date)])
        }}
        className="w-auto sm:min-w-31.25"
        triggerClassName={classNames("justify-center whitespace-nowrap", {
          "bg-primary text-white": lastDay != null,
        })}
        isCompactOnMobile
        placeholder={t("actions.end")}
      />
    </>
  )
}
