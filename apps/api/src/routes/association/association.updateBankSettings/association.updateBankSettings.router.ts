import { updateAssociationBankSettings } from "../../../domain/Association/updateAssociationBankSettings.ts"
import { authenticatedProcedure } from "../../../oRPC.ts"
import { database } from "../../../tools/database/database.ts"
import { assertSuperAdministrator } from "../../../domain/AuthUser/assertSuperAdministrator.ts"

export const associationUpdateBankSettingsRouter =
  authenticatedProcedure.association.updateBankSettings.handler(async ({ input, context }) => {
    const authenticatedUserId = context.auth.userId

    await database.transaction().execute(async (transaction) => {
      await assertSuperAdministrator({
        transaction,
        userId: authenticatedUserId,
        action: "updates the bank settings of associations",
      })
      await updateAssociationBankSettings({
        transaction,
        associationId: input.params.id,
        bankSettings: input.body,
        modifiedBy: authenticatedUserId,
      })
    })
  })
