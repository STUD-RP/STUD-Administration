import crypto from "node:crypto"
import type { AccountingJournal } from "@repo/models/AccountingEntry"
import { ASSOCIATION_TIMEZONE } from "@repo/models/Association"
import { CURRENCY_DEFAULT } from "@repo/models/I18n"
import { calculateMillisecondsFromDuration, getCalendarDayFromDate } from "@repo/utils/date"
import type { JobOutcome } from "@repo/utils/function"
import { handleJob } from "@repo/utils/function"
import type { Insertable } from "kysely"
import { database } from "../database.ts"
import type { Database } from "../types.ts"

const PAYMENTS_FIRST_PAID_AT = new Date("2025-09-15T10:00:00.000Z")
const PAYMENTS_LAST_PAID_AT = new Date("2026-12-18T20:00:00.000Z")
const PAYMENTS_AMOUNTS_CENTS = [1_50, 11_00, 50, 3_00, 25_00, 11_00, 7_50] as const
const PAYMENTS_PER_REFUND = 30
const PAYMENTS_PER_PURCHASE = 12
const PURCHASE_AMOUNT_CENTS = 48_60

/** An association left out has no payment. */
const PAYMENTS_HOURS_APART_BY_SLUG: Record<string, number> = {
  cnamus: 19,
  adecaweb: 27,
  "amicale-ingenieurs-rhin": 160,
  gutenberg: 31,
  "bda-kleber": 95,
  "bde-horizon": 23,
  "bds-les-cigognes": 210,
  "club-robotique-vauban": 130,
  "junior-conseil-neudorf": 75,
}

type PaymentSeed = Insertable<Database["Payment"]> & { paidAt: Date }
type AccountingEntrySeed = Insertable<Database["AccountingEntry"]>

const getPayments = (input: {
  associationId: PaymentSeed["associationId"]
  commissionRate: number
  hoursApart: number
}): PaymentSeed[] => {
  const { associationId, commissionRate, hoursApart } = input
  const paymentsDuration = PAYMENTS_LAST_PAID_AT.getTime() - PAYMENTS_FIRST_PAID_AT.getTime()
  const durationApart = calculateMillisecondsFromDuration({
    duration: { amount: hoursApart, unit: "hour" },
  })
  return Array.from({ length: Math.ceil(paymentsDuration / durationApart) }, (_, index) => {
    const amountCents = PAYMENTS_AMOUNTS_CENTS[index % PAYMENTS_AMOUNTS_CENTS.length] ?? 0
    return {
      id: crypto.randomUUIDv7(),
      associationId,
      status: (index + 1) % PAYMENTS_PER_REFUND === 0 ? "refunded" : "succeeded",
      amountCents,
      commissionCents: Math.floor(amountCents * commissionRate),
      currency: CURRENCY_DEFAULT,
      paidAt: new Date(PAYMENTS_FIRST_PAID_AT.getTime() + index * durationApart),
    }
  })
}

const getAccountingEntries = (payments: PaymentSeed[]): AccountingEntrySeed[] => {
  return payments.flatMap(({ associationId, amountCents, paidAt }, index) => {
    const getEntry = (
      journal: AccountingJournal,
      totalDebitCents: AccountingEntrySeed["totalDebitCents"],
    ): AccountingEntrySeed => {
      return {
        id: crypto.randomUUIDv7(),
        associationId,
        journal,
        date: getCalendarDayFromDate({ date: paidAt, timezone: ASSOCIATION_TIMEZONE }),
        totalDebitCents,
        totalDebitCurrency: CURRENCY_DEFAULT,
      }
    }
    const saleEntries = [getEntry("sale", amountCents), getEntry("customerPayment", amountCents)]
    if (index % PAYMENTS_PER_PURCHASE !== 0) {
      return saleEntries
    }
    return [
      ...saleEntries,
      getEntry("purchase", PURCHASE_AMOUNT_CENTS),
      getEntry("supplierPayment", PURCHASE_AMOUNT_CENTS),
    ]
  })
}

export const seedPayment = async (): Promise<JobOutcome> => {
  return await handleJob({
    name: "Seed Payment",
    handler: async () => {
      const associations = await database
        .selectFrom("Association")
        .select(["Association.id", "Association.slug", "Association.commissionRate"])
        .execute()
      const payments = associations.flatMap(({ id, slug, commissionRate }) => {
        const hoursApart = PAYMENTS_HOURS_APART_BY_SLUG[slug]
        return hoursApart == null
          ? []
          : getPayments({ associationId: id, commissionRate: Number(commissionRate), hoursApart })
      })
      const accountingEntries = getAccountingEntries(payments)
      await Promise.all([
        database.insertInto("Payment").values(payments).execute(),
        database.insertInto("AccountingEntry").values(accountingEntries).execute(),
      ])
      return {
        additionalInformation: `${payments.length} payments, ${accountingEntries.length} accounting entries`,
      }
    },
  })
}
