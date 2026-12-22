import { CURRENCY_DEFAULT } from "@repo/models/I18n"
import type { HandleEventInput } from "../Event/eventHandlers.ts"
import { getEventAssociationId } from "../Event/getEventAssociationId.ts"

/**
 * A refund is always total and final. When it arrives before its payment, nothing tells yet when the payment was made.
 */
export const handlePaymentRefunded = async (
  input: HandleEventInput<"payment.refunded">,
): Promise<void> => {
  const { transaction, event } = input
  const { paymentId, amountCents, split } = event.data
  const associationId = await getEventAssociationId(input)
  await transaction
    .insertInto("Payment")
    .values({
      id: paymentId,
      associationId,
      status: "refunded",
      amountCents,
      commissionCents: split.platformAmountCents,
      currency: CURRENCY_DEFAULT,
      paidAt: null,
    })
    .onConflict((conflict) => {
      return conflict.column("id").doUpdateSet({ status: "refunded" })
    })
    .executeTakeFirst()
}
