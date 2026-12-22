import type { CalendarDay } from "@repo/utils/date"
import { calculateCalendarDay, getCalendarDayFromDate } from "@repo/utils/date"
import { calculateSum } from "@repo/utils/math"
import * as z from "zod"
import type { AccountingJournal, AccountingPeriod, AccountingSummary } from "./AccountingEntry.ts"
import { ASSOCIATION_TIMEZONE } from "./Association.ts"

/**
 * @see https://github.com/STUD-RP/api-gateway/blob/main/contracts/admin.openapi.yaml
 */
export const AccountingJournalV1Zod = z.enum([
  "ACHAT",
  "REGLEMENT_FOURNISSEUR",
  "VENTE",
  "ENCAISSEMENT",
  "OD",
])
export type AccountingJournalV1 = z.infer<typeof AccountingJournalV1Zod>

export const JOURNAL_BY_JOURNAL_V1 = {
  ACHAT: "purchase",
  REGLEMENT_FOURNISSEUR: "supplierPayment",
  VENTE: "sale",
  ENCAISSEMENT: "customerPayment",
  OD: "miscellaneous",
} as const satisfies Record<AccountingJournalV1, AccountingJournal>

const JOURNAL_V1_BY_JOURNAL = {
  purchase: "ACHAT",
  supplierPayment: "REGLEMENT_FOURNISSEUR",
  sale: "VENTE",
  customerPayment: "ENCAISSEMENT",
  miscellaneous: "OD",
} as const satisfies Record<AccountingJournal, AccountingJournalV1>

export const PeriodV1ZodObject = z.object({
  /** Included. */
  from: z.iso.datetime({ offset: true }).optional(),

  /** Excluded. */
  to: z.iso.datetime({ offset: true }).optional(),
})
export type PeriodV1 = z.infer<typeof PeriodV1ZodObject>

const getCalendarDay = (dateTime: string): CalendarDay => {
  return getCalendarDayFromDate({ date: new Date(dateTime), timezone: ASSOCIATION_TIMEZONE })
}

/**
 * An accounting entry has a day and no time, so the period runs from the day of `from` up to the day before the day of `to`. Two periods that follow each other never count an entry twice.
 */
export const getAccountingPeriodFromV1 = (period: PeriodV1): AccountingPeriod => {
  const { from, to } = period
  return {
    accountingFrom: from == null ? null : getCalendarDay(from),
    accountingTo:
      to == null
        ? null
        : calculateCalendarDay({
            calendarDay: getCalendarDay(to),
            duration: { amount: -1, unit: "day" },
          }),
  }
}

export const AccountingSummaryV1ZodObject = z.object({
  entriesCount: z.int(),
  byJournal: z.array(
    z.object({
      journal: AccountingJournalV1Zod,
      entriesCount: z.int(),
      totalDebitCents: z.int(),
    }),
  ),
})
export type AccountingSummaryV1 = z.infer<typeof AccountingSummaryV1ZodObject>

export const getAccountingSummaryV1 = (summary: AccountingSummary): AccountingSummaryV1 => {
  const { byJournal } = summary
  return {
    entriesCount: calculateSum(
      byJournal.map(({ entriesCount }) => {
        return entriesCount
      }),
    ),
    byJournal: byJournal.map(({ journal, entriesCount, totalDebit }) => {
      return {
        journal: JOURNAL_V1_BY_JOURNAL[journal],
        entriesCount,
        totalDebitCents: totalDebit.cents,
      }
    }),
  }
}
