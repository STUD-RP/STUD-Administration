import type { MonthYear } from "@repo/utils/date"
import { getCalendarDayFromDate, getCalendarDayMonthYear } from "@repo/utils/date"
import * as z from "zod"
import { ASSOCIATION_TIMEZONE, AssociationPriceZodObject, AssociationZod } from "./Association.ts"
import {
  getDefaultCatchZod,
  getSortZod,
  MonthYearZod,
  PAGINATION_PER_PAGE_DEFAULT,
  PaginationInformationZod,
  PaginationInputZod,
  SearchQueryZod,
} from "./Entity.ts"
import { PriceZodObject } from "./I18n.ts"

/** The year a payment made at this instant counts in. */
export const getPaymentYear = (paidAt: Date): MonthYear["year"] => {
  const calendarDay = getCalendarDayFromDate({ date: paidAt, timezone: ASSOCIATION_TIMEZONE })
  return getCalendarDayMonthYear(calendarDay).year
}

/** A refunded payment counts in none of them. */
export const PaymentTotalsZod = {
  paymentsCount: z.int().min(0),
  paymentsTotal: PriceZodObject,

  /** What STUD'RP kept of each payment, at the commission rate of that moment. */
  commissions: PriceZodObject,
}

export const CommissionTotalsZod = {
  ...PaymentTotalsZod,

  /** The whole hosting fee, or zero once the commissions of the year reach it. */
  hostingFeeDue: PriceZodObject,
}
export const CommissionTotalsZodObject = z.object(CommissionTotalsZod)
export type CommissionTotals = z.infer<typeof CommissionTotalsZodObject>

export const CommissionMonthZodObject = z.object({ month: MonthYearZod.month, ...PaymentTotalsZod })
export type CommissionMonth = z.infer<typeof CommissionMonthZodObject>

export const CommissionSummaryInputZodObject = z.object({ year: MonthYearZod.year })
export type CommissionSummaryInput = z.infer<typeof CommissionSummaryInputZodObject>

/** The commissions of one association over a year. */
export const CommissionSummaryZodObject = z.object({
  ...CommissionTotalsZod,
  hostingFee: AssociationPriceZodObject,

  /** The months with a payment, from January to December. */
  byMonth: z.array(CommissionMonthZodObject),
})
export type CommissionSummary = z.infer<typeof CommissionSummaryZodObject>

export const CommissionSearchItemZodObject = z.object({
  id: AssociationZod.id,
  name: AssociationZod.name,
  status: AssociationZod.status,
  ...CommissionTotalsZod,
})
export type CommissionSearchItem = z.infer<typeof CommissionSearchItemZodObject>

export const COMMISSION_SORTABLE_FIELDS = [
  "name",
  "status",
  "paymentsCount",
  "paymentsTotal",
  "commissions",
  "hostingFeeDue",
] as const satisfies Array<keyof CommissionSearchItem>
export type CommissionSortableField = (typeof COMMISSION_SORTABLE_FIELDS)[number]

const { sortBy: CommissionSortByZod, sortDirection: CommissionSortDirectionZod } = getSortZod(
  COMMISSION_SORTABLE_FIELDS,
  "name",
)

export const CommissionSearchQueryZod = {
  query: getDefaultCatchZod(SearchQueryZod, null),
  page: getDefaultCatchZod(PaginationInputZod.page, 1),
  perPage: getDefaultCatchZod(PaginationInputZod.perPage, PAGINATION_PER_PAGE_DEFAULT),
  sortBy: CommissionSortByZod,
  sortDirection: CommissionSortDirectionZod,
}
export const CommissionSearchQueryZodObject = z.object(CommissionSearchQueryZod)
export type CommissionSearchQuery = z.infer<typeof CommissionSearchQueryZodObject>

export const CommissionSearchInputZodObject = z.object({
  year: MonthYearZod.year,
  ...CommissionSearchQueryZod,
})
export type CommissionSearchInput = z.infer<typeof CommissionSearchInputZodObject>

export const CommissionSearchOutputZodObject = z.object({
  items: z.array(CommissionSearchItemZodObject),
  totalItems: PaginationInformationZod.totalItems,
  perPage: PaginationInputZod.perPage,

  /** Over every association found, not only those of the page. */
  totals: CommissionTotalsZodObject,
})
export type CommissionSearchOutput = z.infer<typeof CommissionSearchOutputZodObject>
