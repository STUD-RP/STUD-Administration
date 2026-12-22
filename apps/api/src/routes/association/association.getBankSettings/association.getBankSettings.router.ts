import { ORPCError } from "@orpc/server"
import { decrypt } from "@repo/utils/crypto"
import { ENCRYPTION_KEY } from "../../../configuration.ts"
import { authenticatedProcedure } from "../../../oRPC.ts"
import { database } from "../../../tools/database/database.ts"

export const associationGetBankSettingsRouter =
  authenticatedProcedure.association.getBankSettings.handler(async ({ input, context }) => {
    const { id } = input.params

    if (context.auth.role !== "superAdministrator") {
      throw new ORPCError("FORBIDDEN", {
        message: 'Only a "superAdministrator" reads the bank settings of associations.',
      })
    }

    const association = await database
      .selectFrom("Association")
      .select([
        "Association.bankAccountHolderName",
        "Association.bankAccountIBANEncrypted",
        "Association.bankAccountBIC",
        "Association.sumupAccountMerchantCode",
      ])
      .where("Association.id", "=", id)
      .executeTakeFirst()
    if (association == null) {
      throw new ORPCError("NOT_FOUND", { message: `Association "${id}" does not exist.` })
    }

    const {
      bankAccountHolderName,
      bankAccountIBANEncrypted,
      bankAccountBIC,
      sumupAccountMerchantCode,
    } = association
    return {
      bankAccount:
        bankAccountIBANEncrypted == null
          ? null
          : {
              holderName: bankAccountHolderName,
              iban: decrypt(bankAccountIBANEncrypted, ENCRYPTION_KEY),
              bic: bankAccountBIC,
            },
      sumupAccount:
        sumupAccountMerchantCode == null ? null : { merchantCode: sumupAccountMerchantCode },
    }
  })
