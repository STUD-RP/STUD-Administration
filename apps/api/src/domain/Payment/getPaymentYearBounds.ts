import { ASSOCIATION_TIMEZONE } from "@repo/models/Association"
import type { MonthYear } from "@repo/utils/date"
import {
  getCalendarDayStartDate,
  getNextCalendarDayStartDate,
  getYearCalendarDayRange,
} from "@repo/utils/date"

export interface PaymentYearBounds {
  /** Included. */
  startDate: Date

  /** Excluded. */
  endDate: Date
}

export const getPaymentYearBounds = (year: MonthYear["year"]): PaymentYearBounds => {
  const [firstDay, lastDay] = getYearCalendarDayRange(year)
  return {
    startDate: getCalendarDayStartDate({ calendarDay: firstDay, timezone: ASSOCIATION_TIMEZONE }),
    endDate: getNextCalendarDayStartDate({ calendarDay: lastDay, timezone: ASSOCIATION_TIMEZONE }),
  }
}
