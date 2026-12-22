import { ORPCError } from "@orpc/server"
import { getAssociationBankSettings } from "../../../domain/Association/getAssociationBankSettings.ts"
import { database } from "../../../tools/database/database.ts"
import { getAssociationBySlug } from "../getAssociationBySlug.ts"
import { requireAccess, v1Procedure } from "../procedures.ts"

export const getBankSettingsForMoneyRouter = v1Procedure
  .use(requireAccess("MONEY"))
  .getBankSettingsForMoney.handler(async ({ input }) => {
    const { id, slug, commissionRate } = await getAssociationBySlug(input.params.association)
    const { bankAccount, sumupAccount } = await getAssociationBankSettings({
      database,
      associationId: id,
      isLocked: false,
    })
    if (bankAccount == null || sumupAccount == null) {
      throw new ORPCError("NOT_FOUND", {
        message: `Association "${slug}" has no complete bank settings.`,
      })
    }
    return {
      iban: bankAccount.iban,
      sumupMerchantCode: sumupAccount.merchantCode,
      sumupApiKey: sumupAccount.apiKey,
      commissionRate,
    }
  })
