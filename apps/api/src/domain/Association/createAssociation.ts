import { ORPCError } from "@orpc/server"
import type {
  AssociationConflictErrorData,
  AssociationCreate,
  AssociationCreateOutput,
  AssociationSubscription,
} from "@repo/models/Association"
import type { User } from "@repo/models/AuthUser"
import type { Entity } from "@repo/models/Entity"
import type { Transaction } from "kysely"
import { CreateAssociationGroupsJob } from "../../jobs/CreateAssociationGroupsJob.ts"
import type { Database } from "../../tools/database/types.ts"
import { queueAdapter } from "../../tools/queueAdapter.ts"
import { insertLogDataCreate } from "../LogData/insertLogDataCreate.ts"
import { getAssociationColumns } from "./getAssociationColumns.ts"
import { getAssociationFieldsInConflict } from "./getAssociationFieldsInConflict.ts"

export interface CreateAssociationInput {
  transaction: Transaction<Database>

  /** A term of the subscription left out takes its default value. */
  association: AssociationCreate &
    Partial<Pick<AssociationSubscription, "commissionRate" | "hostingFee">>
  modifiedBy: User["id"] | null

  /** The request of another service, `null` for the administration app. */
  requestId: Entity["id"] | null
}

export const createAssociation = async (
  input: CreateAssociationInput,
): Promise<AssociationCreateOutput> => {
  const { transaction, association, modifiedBy, requestId } = input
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

  await CreateAssociationGroupsJob.dispatch({ slug, requestId }).with(queueAdapter(transaction))

  return associationCreated
}
