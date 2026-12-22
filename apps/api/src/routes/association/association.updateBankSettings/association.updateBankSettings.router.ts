import { ORPCError } from "@orpc/server"
import { decrypt } from "@repo/utils/crypto"
import { ENCRYPTION_KEY } from "../../../configuration.ts"
import { getAssociationBankSettingsColumns } from "../../../domain/Association/getAssociationBankSettingsColumns.ts"
import { insertLogDataUpdate } from "../../../domain/LogData/insertLogDataUpdate.ts"
import { authenticatedProcedure } from "../../../oRPC.ts"
import { database } from "../../../tools/database/database.ts"
import { assertSuperAdministrator } from "../assertSuperAdministrator.ts"

const decryptNullable = (encrypted: string | null): string | null => {
  return encrypted == null ? null : decrypt(encrypted, ENCRYPTION_KEY)
}

export const associationUpdateBankSettingsRouter =
  authenticatedProcedure.association.updateBankSettings.handler(async ({ input, context }) => {
    const { id } = input.params
    const { bankAccount, sumupAccount } = input.body
    const authenticatedUserId = context.auth.authJWT.userId

    await database.transaction().execute(async (transaction) => {
      await assertSuperAdministrator({
        transaction,
        userId: authenticatedUserId,
        action: "updates the bank settings of associations",
      })

      const association = await transaction
        .selectFrom("Association")
        .select([
          "Association.bankAccountHolderName",
          "Association.bankAccountIBANEncrypted",
          "Association.bankAccountBIC",
          "Association.sumupAccountMerchantCode",
          "Association.sumupAccountApiKeyEncrypted",
        ])
        .where("Association.id", "=", id)
        .forNoKeyUpdate()
        .executeTakeFirst()
      if (association == null) {
        throw new ORPCError("NOT_FOUND", { message: `Association "${id}" does not exist.` })
      }

      const sumupApiKeyStored = decryptNullable(association.sumupAccountApiKeyEncrypted)
      const sumupApiKey = sumupAccount?.apiKey ?? sumupApiKeyStored
      if (sumupAccount != null && sumupApiKey == null) {
        throw new ORPCError("BAD_REQUEST", {
          message: `Association "${id}" has no SumUp API key to keep.`,
        })
      }
      const sumupAccountUpdated =
        sumupAccount == null || sumupApiKey == null
          ? null
          : { merchantCode: sumupAccount.merchantCode, apiKey: sumupApiKey }

      await transaction
        .updateTable("Association")
        .set(getAssociationBankSettingsColumns({ bankAccount, sumupAccount: sumupAccountUpdated }))
        .where("Association.id", "=", id)
        .executeTakeFirst()

      await insertLogDataUpdate({
        transaction,
        table: "Association",
        entities: [
          {
            entityId: id,
            oldData: {
              bankAccountHolderName: association.bankAccountHolderName,
              bankAccountIBAN: decryptNullable(association.bankAccountIBANEncrypted),
              bankAccountBIC: association.bankAccountBIC,
              sumupAccountMerchantCode: association.sumupAccountMerchantCode,
              sumupAccountApiKey: sumupApiKeyStored,
            },
            newData: {
              bankAccountHolderName: bankAccount?.holderName ?? null,
              bankAccountIBAN: bankAccount?.iban ?? null,
              bankAccountBIC: bankAccount?.bic ?? null,
              sumupAccountMerchantCode: sumupAccountUpdated?.merchantCode ?? null,
              sumupAccountApiKey: sumupAccountUpdated?.apiKey ?? null,
            },
          },
        ],
        modifiedBy: authenticatedUserId,
      })
    })
  })
