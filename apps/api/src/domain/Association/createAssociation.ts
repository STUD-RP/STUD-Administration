import { ORPCError } from "@orpc/server"
import type {
  AssociationConflictErrorData,
  AssociationCreate,
  AssociationCreateOutput,
  AssociationSubscription,
} from "@repo/models/Association"
import type { User } from "@repo/models/AuthUser"
import type { Entity } from "@repo/models/Entity"
import { getAssociationEventData } from "@repo/models/Event"
import type { Transaction } from "kysely"
import { CreateAssociationGroupsJob } from "../../jobs/CreateAssociationGroupsJob.ts"
import type { Database } from "../../tools/database/types.ts"
import { queueAdapter } from "../../tools/queue.ts"
import { publishEvent } from "../Event/publishEvent.ts"
import { insertLogDataCreate } from "../LogData/insertLogDataCreate.ts"
import { getAssociationColumns } from "./getAssociationColumns.ts"
import { getAssociationFieldsInConflict } from "./getAssociationFieldsInConflict.ts"
import { getAssociationsQuery } from "./getAssociationsQuery.ts"

export interface CreateAssociationInput {
  transaction: Transaction<Database>

  /** A term of the subscription left out takes its default value. */
  association: AssociationCreate &
    Partial<Pick<AssociationSubscription, "commissionRate" | "hostingFee">>
  modifiedBy: User["id"] | null

  /** The request of another service, `null` for the administration app. */
  requestId: Entity["id"] | null
  now: Date
}

export const createAssociation = async (
  input: CreateAssociationInput,
): Promise<AssociationCreateOutput> => {
  const { transaction, association, modifiedBy, requestId, now } = input
  const { slug, commissionRate, hostingFee } = association

  const associationCreated = await transaction
    .insertInto("Association")
    .values({
      slug,
      ...getAssociationColumns(association),
      commissionRate,
      hostingFeeCents: hostingFee?.cents,
      hostingFeeCurrency: hostingFee?.currency,
    })
    .onConflict((conflict) => {
      return conflict.doNothing()
    })
    .returning("Association.id")
    .executeTakeFirst()
  if (associationCreated == null) {
    const fields = await getAssociationFieldsInConflict({ transaction, association })
    throw new ORPCError("CONFLICT", {
      message: "Another association already uses these fields.",
      data: { fields } satisfies AssociationConflictErrorData,
    })
  }

  await insertLogDataCreate({
    transaction,
    table: "Association",
    entityId: associationCreated.id,
    modifiedBy,
  })

  await CreateAssociationGroupsJob.dispatch({ slug }).with(queueAdapter(transaction))

  const { id } = associationCreated
  const associationWithDefaults = await getAssociationsQuery(transaction)
    .where("Association.id", "=", id)
    .executeTakeFirstOrThrow()
  await publishEvent({
    transaction,
    type: "association.created",
    association: slug,
    data: getAssociationEventData(associationWithDefaults),
    requestId,
    now,
  })
  return { id }
}
