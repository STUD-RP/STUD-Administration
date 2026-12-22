import type { Association } from "@repo/models/Association"
import type { Entity } from "@repo/models/Entity"
import { getAssociationEventData } from "@repo/models/Event"
import { database } from "../../tools/database/database.ts"
import { publishEvent } from "../Event/publishEvent.ts"
import { getAssociationsQuery } from "./getAssociationsQuery.ts"

export interface PublishAssociationInput extends Pick<Association, "slug"> {
  /** The request of another service that created the association, `null` for the administration app. */
  requestId: Entity["id"] | null
}

/**
 * Tells the other services that the association exists, as it is now. Doing it again changes nothing.
 *
 * An update made before publishes nothing, as this event already carries it.
 */
export const publishAssociation = async (input: PublishAssociationInput): Promise<void> => {
  const { slug, requestId } = input
  await database.transaction().execute(async (transaction) => {
    const associationToPublish = await transaction
      .updateTable("Association")
      .set((expression) => {
        return { publishedAt: expression.fn("now") }
      })
      .where("Association.slug", "=", slug)
      .where("Association.publishedAt", "is", null)
      .returning("Association.createdAt")
      .executeTakeFirst()
    if (associationToPublish == null) {
      return
    }
    const association = await getAssociationsQuery(transaction)
      .where("Association.slug", "=", slug)
      .executeTakeFirstOrThrow()
    await publishEvent({
      transaction,
      type: "association.created",
      association: slug,
      data: getAssociationEventData(association),
      requestId,
      occurredAt: associationToPublish.createdAt,
    })
  })
}
