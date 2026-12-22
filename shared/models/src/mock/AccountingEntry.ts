import type { AccountingSummary } from "../AccountingEntry.ts"

export const ACCOUNTING_SUMMARY_MOCK = {
  byJournal: [
    { journal: "purchase", entriesCount: 12, totalDebit: { cents: 583_20, currency: "EUR" } },
    { journal: "sale", entriesCount: 1204, totalDebit: { cents: 8412_50, currency: "EUR" } },
  ],
} as const satisfies AccountingSummary
