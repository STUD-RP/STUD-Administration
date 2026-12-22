import { updateAssociationBankSettings } from "../../../domain/Association/updateAssociationBankSettings.ts"
import { database } from "../../../tools/database/database.ts"
import { getAssociationBySlug } from "../getAssociationBySlug.ts"
import { getBankSettingsMasked } from "../getBankSettingsMasked.ts"
import { requireAccess, v1Procedure } from "../procedures.ts"

export const putBankSettingsRouter = v1Procedure
  .use(requireAccess("STUDRP_ADMIN"))
  .putBankSettings.handler(async ({ input }) => {
    const { iban, sumupMerchantCode, sumupApiKey } = input.body

    const { id } = await getAssociationBySlug(input.params.association)
    await database.transaction().execute(async (transaction) => {
      await updateAssociationBankSettings({
        transaction,
        associationId: id,
        bankSettings: {
          bankAccount: { iban },
          sumupAccount: { merchantCode: sumupMerchantCode, apiKey: sumupApiKey },
        },
        modifiedBy: null,
      })
    })
    return await getBankSettingsMasked(id)
  })
