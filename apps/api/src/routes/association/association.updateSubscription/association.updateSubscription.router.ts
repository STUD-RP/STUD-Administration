import { ORPCError } from "@orpc/server"
import { getAssociationSubscriptionColumns } from "../../../domain/Association/getAssociationColumns.ts"
import { insertLogDataUpdate } from "../../../domain/LogData/insertLogDataUpdate.ts"
import { authenticatedProcedure } from "../../../oRPC.ts"
import { database } from "../../../tools/database/database.ts"
import { assertSuperAdministrator } from "../assertSuperAdministrator.ts"
import { getAssociationsQuery } from "../getAssociationsQuery.ts"

export const associationUpdateSubscriptionRouter =
  authenticatedProcedure.association.updateSubscription.handler(async ({ input, context }) => {
    const { id } = input.params
    const authenticatedUserId = context.auth.authJWT.userId

    await database.transaction().execute(async (transaction) => {
      await assertSuperAdministrator({
        transaction,
        userId: authenticatedUserId,
        action: "updates the subscription of associations",
      })

      const association = await getAssociationsQuery(transaction)
        .where("Association.id", "=", id)
        .forNoKeyUpdate()
        .executeTakeFirst()
      if (association == null) {
        throw new ORPCError("NOT_FOUND", { message: `Association "${id}" does not exist.` })
      }

      await transaction
        .updateTable("Association")
        .set(getAssociationSubscriptionColumns(input.body))
        .where("Association.id", "=", id)
        .executeTakeFirst()

      await insertLogDataUpdate({
        transaction,
        table: "Association",
        entities: [{ entityId: id, oldData: association, newData: input.body }],
        modifiedBy: authenticatedUserId,
      })
    })
  })
