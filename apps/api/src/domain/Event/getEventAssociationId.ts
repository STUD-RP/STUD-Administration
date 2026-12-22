import type { Association } from "@repo/models/Association"
import type { EventReceivedType } from "@repo/models/Event"
import type { HandleEventInput } from "./eventHandlers.ts"

/**
 * Throws when no association has the slug of the event, so the event is not handled and no money is silently left out.
 */
export const getEventAssociationId = async <Type extends EventReceivedType>(
  input: HandleEventInput<Type>,
): Promise<Association["id"]> => {
  const { transaction, event } = input
  const association = await transaction
    .selectFrom("Association")
    .select("Association.id")
    .where("Association.slug", "=", event.association)
    .executeTakeFirst()
  if (association == null) {
    throw new Error(`Association "${event.association}" does not exist.`)
  }
  return association.id
}
