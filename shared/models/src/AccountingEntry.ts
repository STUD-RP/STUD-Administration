import * as z from "zod"
import { getCalendarDayFilterZod } from "./Entity.ts"
import { PriceZodObject } from "./I18n.ts"

/** Which book of the accounts of an association an entry belongs to. */
export const ACCOUNTING_JOURNALS = [
  "purchase",
  "supplierPayment",
  "sale",
  "customerPayment",
  "miscellaneous",
] as const
export type AccountingJournal = (typeof ACCOUNTING_JOURNALS)[number]
export const AccountingJournalZod = z.enum(ACCOUNTING_JOURNALS)

/** Both days are included. `null` leaves that side open. */
export const AccountingPeriodZod = {
  accountingFrom: getCalendarDayFilterZod(),
  accountingTo: getCalendarDayFilterZod(),
}
export const AccountingPeriodZodObject = z.object(AccountingPeriodZod)
export type AccountingPeriod = z.infer<typeof AccountingPeriodZodObject>

export const AccountingJournalTotalsZodObject = z.object({
  journal: AccountingJournalZod,
  entriesCount: z.int().min(0),
  totalDebit: PriceZodObject,
})
export type AccountingJournalTotals = z.infer<typeof AccountingJournalTotalsZodObject>

export const AccountingSummaryZodObject = z.object({
  /** The journals with an entry, in the order of `ACCOUNTING_JOURNALS`. */
  byJournal: z.array(AccountingJournalTotalsZodObject),
})
export type AccountingSummary = z.infer<typeof AccountingSummaryZodObject>
