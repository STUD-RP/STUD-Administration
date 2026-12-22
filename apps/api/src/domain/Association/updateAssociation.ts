import { ORPCError } from "@orpc/server"
import type {
  Association,
  AssociationConflictErrorData,
  AssociationEditable,
  AssociationSubscription,
} from "@repo/models/Association"
import type { User } from "@repo/models/AuthUser"
import type { Entity } from "@repo/models/Entity"
import { getAssociationEventData } from "@repo/models/Event"
import type { LogDataFields } from "@repo/models/LogData"
import { omitUndefined } from "@repo/utils/object"
import type { Expression, SqlBool, Transaction } from "kysely"
import type { Database } from "../../tools/database/types.ts"
import { publishEvent } from "../Event/publishEvent.ts"
import { insertLogDataUpdate } from "../LogData/insertLogDataUpdate.ts"
import {
  getAssociationAddressColumns,
  getAssociationColumns,
  getAssociationSubscriptionColumns,
} from "./getAssociationColumns.ts"
import { getAssociationFieldsInConflict } from "./getAssociationFieldsInConflict.ts"
import { getAssociationsQuery } from "./getAssociationsQuery.ts"

const getAssociationLogDataFields = (
  association: AssociationEditable & AssociationSubscription,
): Partial<LogDataFields["Association"]> => {
  return {
    name: association.name,
    siret: association.siret,
    ...getAssociationAddressColumns(association.address),
    logoUrl: association.logoUrl,
    primaryColor: association.primaryColor,
    defaultVatRate: association.defaultVatRate,
    overdraftLimit: association.overdraftLimit,
    membershipFee: association.membershipFee,
    status: association.status,
    commissionRate: association.commissionRate,
    hostingFee: association.hostingFee,
  }
}

export interface UpdateAssociationInput {
  transaction: Transaction<Database>
  associationId: Association["id"]

  /** Which associations the caller manages, `null` when they manage every one. */
  managedAssociationsCondition: Expression<SqlBool> | null

  /** A field left out keeps its value. */
  changes: Partial<AssociationEditable & AssociationSubscription>
  modifiedBy: User["id"] | null

  /** The request of another service, `null` for the administration app. */
  requestId: Entity["id"] | null
  now: Date
}

/**
 * The event leaves the branding out, but the other services show it, so they read it again when it changes.
 */
const getIsPublishedChange = (
  association: Association,
  associationChanged: Association,
): boolean => {
  const [before, after] = [association, associationChanged].map((version) => {
    const { logoUrl, primaryColor } = version
    return JSON.stringify([getAssociationEventData(version), logoUrl, primaryColor])
  })
  return before !== after
}

export const updateAssociation = async (input: UpdateAssociationInput): Promise<void> => {
  const {
    transaction,
    associationId,
    managedAssociationsCondition,
    changes,
    modifiedBy,
    requestId,
    now,
  } = input

  let associationQuery = getAssociationsQuery(transaction)
    .select("Association.publishedAt")
    .where("Association.id", "=", associationId)
    .forUpdate()
  if (managedAssociationsCondition != null) {
    associationQuery = associationQuery.where(managedAssociationsCondition)
  }
  const associationWithPublication = await associationQuery.executeTakeFirst()
  if (associationWithPublication == null) {
    throw new ORPCError("NOT_FOUND", {
      message: `Association "${associationId}" does not exist.`,
    })
  }

  const { publishedAt, ...association } = associationWithPublication
  const associationChanged: Association = { ...association, ...omitUndefined(changes) }
  const associationUpdated = await transaction
    .updateTable("Association")
    .set({
      ...getAssociationColumns(associationChanged),
      ...getAssociationSubscriptionColumns(associationChanged),
    })
    .where("Association.id", "=", associationId)
    .where((expression) => {
      return expression.not(
        expression.exists(
          expression
            .selectFrom("Association as AssociationOther")
            .select("AssociationOther.id")
            .where("AssociationOther.id", "!=", associationId)
            .where((expressionOther) => {
              return expressionOther.or([
                expressionOther("AssociationOther.name", "=", associationChanged.name),
                expressionOther("AssociationOther.siret", "=", associationChanged.siret),
              ])
            }),
        ),
      )
    })
    .returning("Association.id")
    .executeTakeFirst()
  if (associationUpdated == null) {
    const { name, siret } = associationChanged
    const fields = await getAssociationFieldsInConflict({
      transaction,
      association: { name, siret },
      associationIdExcluded: associationId,
    })
    throw new ORPCError("CONFLICT", {
      message: "Another association already uses these fields.",
      data: { fields } satisfies AssociationConflictErrorData,
    })
  }

  await insertLogDataUpdate({
    transaction,
    table: "Association",
    entities: [
      {
        entityId: associationId,
        oldData: getAssociationLogDataFields(association),
        newData: getAssociationLogDataFields(associationChanged),
      },
    ],
    modifiedBy,
  })

  if (publishedAt != null && getIsPublishedChange(association, associationChanged)) {
    await publishEvent({
      transaction,
      type: "association.updated",
      association: association.slug,
      data: getAssociationEventData(associationChanged),
      requestId,
      occurredAt: now,
    })
  }
}
