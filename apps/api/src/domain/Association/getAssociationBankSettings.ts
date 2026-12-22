import { ORPCError } from "@orpc/server"
import type { Association } from "@repo/models/Association"
import { decrypt } from "@repo/utils/crypto"
import type { Kysely } from "kysely"
import { ENCRYPTION_KEY } from "../../configuration.ts"
import type { Database } from "../../tools/database/types.ts"
import type { AssociationBankSettingsSecret } from "./getAssociationBankSettingsColumns.ts"

export interface GetAssociationBankSettingsInput {
  database: Kysely<Database>
  associationId: Association["id"]

  /** Whether the bank settings stay the same until the transaction ends. */
  isLocked: boolean
}

export const getAssociationBankSettings = async (
  input: GetAssociationBankSettingsInput,
): Promise<AssociationBankSettingsSecret> => {
  const { database, associationId, isLocked } = input

  const associationQuery = database
    .selectFrom("Association")
    .select([
      "Association.bankAccountHolderName",
      "Association.bankAccountIBANEncrypted",
      "Association.bankAccountBIC",
      "Association.sumupAccountMerchantCode",
      "Association.sumupAccountApiKeyEncrypted",
    ])
    .where("Association.id", "=", associationId)
  const association = await (
    isLocked ? associationQuery.forNoKeyUpdate() : associationQuery
  ).executeTakeFirst()
  if (association == null) {
    throw new ORPCError("NOT_FOUND", {
      message: `Association "${associationId}" does not exist.`,
    })
  }

  const {
    bankAccountHolderName,
    bankAccountIBANEncrypted,
    bankAccountBIC,
    sumupAccountMerchantCode,
    sumupAccountApiKeyEncrypted,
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
      sumupAccountMerchantCode == null || sumupAccountApiKeyEncrypted == null
        ? null
        : {
            merchantCode: sumupAccountMerchantCode,
            apiKey: decrypt(sumupAccountApiKeyEncrypted, ENCRYPTION_KEY),
          },
  }
}
