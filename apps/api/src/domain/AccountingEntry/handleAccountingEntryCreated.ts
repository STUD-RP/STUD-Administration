import { JOURNAL_BY_JOURNAL_V1 } from "@repo/models/AccountingEntryV1"
import { CURRENCY_DEFAULT } from "@repo/models/I18n"
import { calculateSum } from "@repo/utils/math"
import type { HandleEventInput } from "../Event/eventHandlers.ts"
import { getEventAssociationId } from "../Event/getEventAssociationId.ts"

/**
 * An entry never changes once created.
 */
export const handleAccountingEntryCreated = async (
  input: HandleEventInput<"accounting.entry.created">,
): Promise<void> => {
  const { transaction, event } = input
  const { entryId, journal, date, totalDebitCents, lines } = event.data
  const associationId = await getEventAssociationId(input)
  const linesDebitCents = lines.map(({ debitCents }) => {
    return debitCents
  })
  await transaction
    .insertInto("AccountingEntry")
    .values({
      id: entryId,
      associationId,
      journal: JOURNAL_BY_JOURNAL_V1[journal],
      date,
      totalDebitCents: totalDebitCents ?? calculateSum(linesDebitCents),
      totalDebitCurrency: CURRENCY_DEFAULT,
    })
    .onConflict((conflict) => {
      return conflict.column("id").doNothing()
    })
    .executeTakeFirst()
}
