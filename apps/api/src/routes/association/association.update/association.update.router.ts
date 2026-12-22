import { ORPCError } from "@orpc/server"
import type { AssociationConflictErrorData, AssociationEditable } from "@repo/models/Association"
import type { LogDataFields } from "@repo/models/LogData"
import { expressionBuilder } from "kysely"
import {
  getAssociationAddressColumns,
  getAssociationColumns,
} from "../../../domain/Association/getAssociationColumns.ts"
import { getManagedAssociationsCondition } from "../../../domain/Association/getManagedAssociationsCondition.ts"
import { insertLogDataUpdate } from "../../../domain/LogData/insertLogDataUpdate.ts"
import { authenticatedProcedure } from "../../../oRPC.ts"
import { database } from "../../../tools/database/database.ts"
import type { Database } from "../../../tools/database/types.ts"
import { getAssociationFieldsInConflict } from "../getAssociationFieldsInConflict.ts"
import { getAssociationsQuery } from "../getAssociationsQuery.ts"

const getAssociationLogDataFields = (
  association: AssociationEditable,
): Partial<LogDataFields["Association"]> => {
  const { address, ...associationWithoutAddress } = association
  return { ...associationWithoutAddress, ...getAssociationAddressColumns(address) }
}

export const associationUpdateRouter = authenticatedProcedure.association.update.handler(
  async ({ input, context }) => {
    const { id } = input.params
    const { name, siret } = input.body
    const authenticatedUserId = context.auth.authJWT.userId

    await database.transaction().execute(async (transaction) => {
      const authenticatedUser = await transaction
        .selectFrom("User")
        .select("User.role")
        .where("User.id", "=", authenticatedUserId)
        .forShare()
        .executeTakeFirst()
      if (authenticatedUser == null) {
        throw new ORPCError("UNAUTHORIZED")
      }

      let associationQuery = getAssociationsQuery(transaction)
        .where("Association.id", "=", id)
        .forUpdate()
      const managedAssociationsCondition = getManagedAssociationsCondition({
        expression: expressionBuilder<Database, "Association">(),
        auth: { ...context.auth, role: authenticatedUser.role },
      })
      if (managedAssociationsCondition != null) {
        associationQuery = associationQuery.where(managedAssociationsCondition)
      }
      const association = await associationQuery.executeTakeFirst()
      if (association == null) {
        throw new ORPCError("NOT_FOUND", { message: `Association "${id}" does not exist.` })
      }

      const associationUpdated = await transaction
        .updateTable("Association")
        .set(getAssociationColumns(input.body))
        .where("Association.id", "=", id)
        .where((expression) => {
          return expression.not(
            expression.exists(
              expression
                .selectFrom("Association as AssociationOther")
                .select("AssociationOther.id")
                .where("AssociationOther.id", "!=", id)
                .where((expressionOther) => {
                  return expressionOther.or([
                    expressionOther("AssociationOther.name", "=", name),
                    expressionOther("AssociationOther.siret", "=", siret),
                  ])
                }),
            ),
          )
        })
        .returning("Association.id")
        .executeTakeFirst()
      if (associationUpdated == null) {
        const fields = await getAssociationFieldsInConflict({
          transaction,
          association: input.body,
          associationIdExcluded: id,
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
            entityId: id,
            oldData: getAssociationLogDataFields(association),
            newData: getAssociationLogDataFields(input.body),
          },
        ],
        modifiedBy: authenticatedUserId,
      })
    })
  },
)
