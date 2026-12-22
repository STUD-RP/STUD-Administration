import { updateAssociation } from "../../../domain/Association/updateAssociation.ts"
import { authenticatedProcedure } from "../../../oRPC.ts"
import { database } from "../../../tools/database/database.ts"
import { assertSuperAdministrator } from "../../../domain/AuthUser/assertSuperAdministrator.ts"

export const associationUpdateSubscriptionRouter =
  authenticatedProcedure.association.updateSubscription.handler(async ({ input, context }) => {
    const authenticatedUserId = context.auth.userId

    await database.transaction().execute(async (transaction) => {
      await assertSuperAdministrator({
        transaction,
        userId: authenticatedUserId,
        action: "updates the subscription of associations",
      })
      await updateAssociation({
        transaction,
        associationId: input.params.id,
        managedAssociationsCondition: null,
        changes: input.body,
        modifiedBy: authenticatedUserId,
        requestId: null,
        now: context.now,
      })
    })
  })
