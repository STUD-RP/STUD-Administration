import { CURRENCY_DEFAULT } from "@repo/models/I18n"
import type { HandleEventInput } from "../Event/eventHandlers.ts"
import { getEventAssociationId } from "../Event/getEventAssociationId.ts"

/**
 * The refund of a payment may arrive before it, so the status of a payment that is already there stays the same.
 */
export const handlePaymentSucceeded = async (
  input: HandleEventInput<"payment.succeeded">,
): Promise<void> => {
  const { transaction, event } = input
  const { paymentId, amountCents, split } = event.data
  const associationId = await getEventAssociationId(input)
  await transaction
    .insertInto("Payment")
    .values({
      id: paymentId,
      associationId,
      status: "succeeded",
      amountCents,
      commissionCents: split.platformAmountCents,
      currency: CURRENCY_DEFAULT,
      paidAt: event.occurredAt,
    })
    .onConflict((conflict) => {
      return conflict.column("id").doUpdateSet((expression) => {
        return {
          amountCents: expression.ref("excluded.amountCents"),
          commissionCents: expression.ref("excluded.commissionCents"),
          paidAt: expression.ref("excluded.paidAt"),
        }
      })
    })
    .executeTakeFirst()
}
