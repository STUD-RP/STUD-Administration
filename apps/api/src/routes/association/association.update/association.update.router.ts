import { expressionBuilder } from "kysely"
import { getManagedAssociationsCondition } from "../../../domain/Association/getManagedAssociationsCondition.ts"
import { updateAssociation } from "../../../domain/Association/updateAssociation.ts"
import { lockAuth } from "../../../domain/AuthUser/lockAuth.ts"
import { authenticatedProcedure } from "../../../oRPC.ts"
import { database } from "../../../tools/database/database.ts"
import type { Database } from "../../../tools/database/types.ts"

export const associationUpdateRouter = authenticatedProcedure.association.update.handler(
  async ({ input, context }) => {
    await database.transaction().execute(async (transaction) => {
      const auth = await lockAuth({ transaction, auth: context.auth })

      await updateAssociation({
        transaction,
        associationId: input.params.id,
        managedAssociationsCondition: getManagedAssociationsCondition({
          expression: expressionBuilder<Database, "Association">(),
          auth,
        }),
        changes: input.body,
        modifiedBy: context.auth.userId,
        requestId: null,
        now: context.now,
      })
    })
  },
)
