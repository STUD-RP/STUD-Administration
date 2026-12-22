import { ORPCError } from "@orpc/server"
import type {
  Association,
  AssociationConflictErrorData,
  AssociationEditable,
  AssociationSubscription,
} from "@repo/models/Association"
import type { User } from "@repo/models/AuthUser"
import type { LogDataFields } from "@repo/models/LogData"
import { omitUndefined } from "@repo/utils/object"
import type { Expression, SqlBool, Transaction } from "kysely"
import type { Database } from "../../tools/database/types.ts"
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
}

export const updateAssociation = async (input: UpdateAssociationInput): Promise<void> => {
  const { transaction, associationId, managedAssociationsCondition, changes, modifiedBy } = input

  let associationQuery = getAssociationsQuery(transaction)
    .where("Association.id", "=", associationId)
    .forUpdate()
  if (managedAssociationsCondition != null) {
    associationQuery = associationQuery.where(managedAssociationsCondition)
  }
  const association = await associationQuery.executeTakeFirst()
  if (association == null) {
    throw new ORPCError("NOT_FOUND", {
      message: `Association "${associationId}" does not exist.`,
    })
  }

  const associationChanged = { ...association, ...omitUndefined(changes) }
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
}
