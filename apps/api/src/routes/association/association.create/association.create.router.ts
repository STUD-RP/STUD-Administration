import { ORPCError } from "@orpc/server"
import type { AssociationConflictErrorData } from "@repo/models/Association"
import { getAssociationColumns } from "../../../domain/Association/getAssociationColumns.ts"
import { insertLogDataCreate } from "../../../domain/LogData/insertLogDataCreate.ts"
import { authenticatedProcedure } from "../../../oRPC.ts"
import { database } from "../../../tools/database/database.ts"
import { getAssociationFieldsInConflict } from "../getAssociationFieldsInConflict.ts"

export const associationCreateRouter = authenticatedProcedure.association.create.handler(
  async ({ input, context }) => {
    const authenticatedUserId = context.auth.authJWT.userId

    return await database.transaction().execute(async (transaction) => {
      const authenticatedUser = await transaction
        .selectFrom("User")
        .select("User.role")
        .where("User.id", "=", authenticatedUserId)
        .forShare()
        .executeTakeFirst()
      if (authenticatedUser?.role !== "superAdministrator") {
        throw new ORPCError("FORBIDDEN", {
          message: 'Only a "superAdministrator" creates associations.',
        })
      }

      const associationCreated = await transaction
        .insertInto("Association")
        .values(getAssociationColumns(input.body))
        .onConflict((conflict) => {
          return conflict.doNothing()
        })
        .returning("Association.id")
        .executeTakeFirst()
      if (associationCreated == null) {
        const fields = await getAssociationFieldsInConflict({
          transaction,
          association: input.body,
        })
        throw new ORPCError("CONFLICT", {
          message: "Another association already uses these fields.",
          data: { fields } satisfies AssociationConflictErrorData,
        })
      }

      await insertLogDataCreate({
        transaction,
        table: "Association",
        entityId: associationCreated.id,
        modifiedBy: authenticatedUserId,
      })
      return associationCreated
    })
  },
)
