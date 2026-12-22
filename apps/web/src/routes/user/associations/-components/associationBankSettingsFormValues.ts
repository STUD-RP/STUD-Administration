import type {
  AssociationBankAccount,
  AssociationBankSettings,
  AssociationBankSettingsUpdate,
  AssociationSumupAccount,
} from "@repo/models/Association"
import {
  AssociationBankAccountZod,
  AssociationBankAccountZodObject,
  AssociationBankSettingsZodObject,
  AssociationSumupAccountZodObject,
  AssociationSumupApiKeyZod,
  formatIBAN,
} from "@repo/models/Association"
import type * as z from "zod"
import { getNullWhenEmptyZod } from "./getNullWhenEmptyZod.ts"

export interface AssociationBankSettingsFormValues {
  bankAccount: Record<keyof AssociationBankAccount, string>
  sumupAccount: Record<keyof AssociationSumupAccount | "apiKey", string>
}

export interface GetAssociationBankSettingsFormZodObjectInput {
  isSumupApiKeyStored: boolean
}
export const getAssociationBankSettingsFormZodObject = (
  input: GetAssociationBankSettingsFormZodObjectInput,
): z.ZodType<AssociationBankSettingsUpdate> => {
  const { isSumupApiKeyStored } = input
  return AssociationBankSettingsZodObject.extend({
    bankAccount: getNullWhenEmptyZod(
      AssociationBankAccountZodObject.extend({
        holderName: getNullWhenEmptyZod(AssociationBankAccountZod.holderName),
        bic: getNullWhenEmptyZod(AssociationBankAccountZod.bic),
      }),
    ),
    sumupAccount: getNullWhenEmptyZod(
      AssociationSumupAccountZodObject.extend({
        apiKey: isSumupApiKeyStored
          ? getNullWhenEmptyZod(AssociationSumupApiKeyZod)
          : AssociationSumupApiKeyZod,
      }),
    ),
  })
}

export const getAssociationBankSettingsFormValues = (
  bankSettings: AssociationBankSettings,
): AssociationBankSettingsFormValues => {
  const { bankAccount, sumupAccount } = bankSettings
  return {
    bankAccount: {
      holderName: bankAccount?.holderName ?? "",
      iban: bankAccount == null ? "" : formatIBAN(bankAccount.iban),
      bic: bankAccount?.bic ?? "",
    },
    sumupAccount: { merchantCode: sumupAccount?.merchantCode ?? "", apiKey: "" },
  }
}
