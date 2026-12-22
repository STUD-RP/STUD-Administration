import type { AccountingJournalV1 } from "@repo/models/AccountingEntryV1"
import type { Association } from "@repo/models/Association"
import type { AccountingEntryEventData, EventReceived, PaymentEventData } from "@repo/models/Event"
import { EventReceivedZodObject } from "@repo/models/Event"
import crypto from "node:crypto"
import { handleEvent } from "../domain/Event/eventHandlers.ts"
import { runInTransactionTest } from "./utils.ts"

export interface PaymentEventTestInput {
  type?: "payment.succeeded" | "payment.refunded"
  association?: Association["slug"]
  paymentId?: PaymentEventData["paymentId"]
  occurredAt?: string
  amountCents?: number
  commissionCents?: number
}
export const getPaymentEventTest = (input: PaymentEventTestInput = {}): EventReceived => {
  const {
    type = "payment.succeeded",
    association = "cnamus",
    paymentId = crypto.randomUUIDv7(),
    occurredAt = "2026-11-10T10:42:00Z",
    amountCents = 11_00,
    commissionCents = 49,
  } = input
  return EventReceivedZodObject.parse({
    id: crypto.randomUUIDv7(),
    type,
    version: 1,
    association,
    occurredAt,
    data: { paymentId, amountCents, split: { platformAmountCents: commissionCents } },
  })
}

export interface AccountingEntryEventTestInput {
  association?: Association["slug"]
  entryId?: AccountingEntryEventData["entryId"]
  journal?: AccountingJournalV1
  date?: string
  totalDebitCents?: number
  linesDebitCents?: number[]
}
export const getAccountingEntryEventTest = (
  input: AccountingEntryEventTestInput = {},
): EventReceived => {
  const {
    association = "cnamus",
    entryId = crypto.randomUUIDv7(),
    journal = "VENTE",
    date = "2026-11-10",
    totalDebitCents,
    linesDebitCents = [],
  } = input
  return EventReceivedZodObject.parse({
    id: crypto.randomUUIDv7(),
    type: "accounting.entry.created",
    version: 1,
    association,
    occurredAt: "2026-11-10T10:42:00Z",
    data: {
      entryId,
      journal,
      date,
      totalDebitCents,
      lines: linesDebitCents.map((debitCents) => {
        return { debitCents }
      }),
    },
  })
}

/**
 * Changes what the events change once they are received, one after the other.
 */
export const handleEventsTest = async (events: EventReceived[]): Promise<void> => {
  await runInTransactionTest(async (transaction) => {
    for (const event of events) {
      await handleEvent(event.type, { transaction, event })
    }
  })
}
