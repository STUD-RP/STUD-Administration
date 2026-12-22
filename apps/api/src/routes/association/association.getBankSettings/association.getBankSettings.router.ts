import { ORPCError } from "@orpc/server"
import { getAssociationBankSettings } from "../../../domain/Association/getAssociationBankSettings.ts"
import { authenticatedProcedure } from "../../../oRPC.ts"
import { database } from "../../../tools/database/database.ts"

export const associationGetBankSettingsRouter =
  authenticatedProcedure.association.getBankSettings.handler(async ({ input, context }) => {
    if (context.auth.role !== "superAdministrator") {
      throw new ORPCError("FORBIDDEN", {
        message: 'Only a "superAdministrator" reads the bank settings of associations.',
      })
    }

    const { bankAccount, sumupAccount } = await getAssociationBankSettings({
      database,
      associationId: input.params.id,
      isLocked: false,
    })
    return {
      bankAccount,
      sumupAccount: sumupAccount == null ? null : { merchantCode: sumupAccount.merchantCode },
    }
  })
