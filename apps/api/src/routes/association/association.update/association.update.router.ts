import { ORPCError } from "@orpc/server"
import type { AssociationConflictErrorData } from "@repo/models/Association"
import { expressionBuilder } from "kysely"
import { getAssociationColumns } from "../../../domain/Association/getAssociationColumns.ts"
import { getManagedAssociationsCondition } from "../../../domain/Association/getManagedAssociationsCondition.ts"
import { authenticatedProcedure } from "../../../oRPC.ts"
import { database } from "../../../tools/database/database.ts"
import type { Database } from "../../../tools/database/types.ts"
import { getAssociationFieldsInConflict } from "../getAssociationFieldsInConflict.ts"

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

      let associationQuery = transaction
        .selectFrom("Association")
        .select("Association.id")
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
      if (associationUpdated != null) {
        return
      }

      const fields = await getAssociationFieldsInConflict({
        transaction,
        association: input.body,
        associationIdExcluded: id,
      })
      throw new ORPCError("CONFLICT", {
        message: "Another association already uses these fields.",
        data: { fields } satisfies AssociationConflictErrorData,
      })
    })
  },
)
