import type {
  AssociationBankSettings,
  AssociationSumupAccount,
  AssociationSumupApiKey,
} from "@repo/models/Association"
import { encrypt } from "@repo/utils/crypto"
import type { Updateable } from "kysely"
import { ENCRYPTION_KEY } from "../../configuration.ts"
import type { Database } from "../../tools/database/types.ts"

/** The bank settings with the API key in clear, which never leaves the API. */
export interface AssociationBankSettingsSecret extends Pick<
  AssociationBankSettings,
  "bankAccount"
> {
  sumupAccount: (AssociationSumupAccount & { apiKey: AssociationSumupApiKey }) | null
}

type AssociationBankSettingsColumns = Required<
  Pick<
    Updateable<Database["Association"]>,
    | "bankAccountHolderName"
    | "bankAccountIBANEncrypted"
    | "bankAccountBIC"
    | "sumupAccountMerchantCode"
    | "sumupAccountApiKeyEncrypted"
  >
>

export const getAssociationBankSettingsColumns = (
  bankSettings: AssociationBankSettingsSecret,
): AssociationBankSettingsColumns => {
  const { bankAccount, sumupAccount } = bankSettings
  return {
    bankAccountHolderName: bankAccount?.holderName ?? null,
    bankAccountIBANEncrypted:
      bankAccount == null ? null : encrypt(bankAccount.iban, ENCRYPTION_KEY),
    bankAccountBIC: bankAccount?.bic ?? null,
    sumupAccountMerchantCode: sumupAccount?.merchantCode ?? null,
    sumupAccountApiKeyEncrypted:
      sumupAccount == null ? null : encrypt(sumupAccount.apiKey, ENCRYPTION_KEY),
  }
}
