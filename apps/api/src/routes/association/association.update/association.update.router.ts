import { ORPCError } from "@orpc/server"
import { expressionBuilder } from "kysely"
import { getManagedAssociationsCondition } from "../../../domain/Association/getManagedAssociationsCondition.ts"
import { updateAssociation } from "../../../domain/Association/updateAssociation.ts"
import { authenticatedProcedure } from "../../../oRPC.ts"
import { database } from "../../../tools/database/database.ts"
import type { Database } from "../../../tools/database/types.ts"

export const associationUpdateRouter = authenticatedProcedure.association.update.handler(
  async ({ input, context }) => {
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

      await updateAssociation({
        transaction,
        associationId: input.params.id,
        managedAssociationsCondition: getManagedAssociationsCondition({
          expression: expressionBuilder<Database, "Association">(),
          auth: { ...context.auth, role: authenticatedUser.role },
        }),
        changes: input.body,
        modifiedBy: authenticatedUserId,
        requestId: null,
        now: context.now,
      })
    })
  },
)
