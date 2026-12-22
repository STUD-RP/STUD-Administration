import { ORPCError } from "@orpc/server"
import type { Association, AssociationBankSettingsUpdate } from "@repo/models/Association"
import type { User } from "@repo/models/AuthUser"
import type { AssociationBankSettingsLogDataFields } from "@repo/models/LogData"
import type { Transaction } from "kysely"
import type { Database } from "../../tools/database/types.ts"
import { insertLogDataUpdate } from "../LogData/insertLogDataUpdate.ts"
import { getAssociationBankSettings } from "./getAssociationBankSettings.ts"
import type { AssociationBankSettingsSecret } from "./getAssociationBankSettingsColumns.ts"
import { getAssociationBankSettingsColumns } from "./getAssociationBankSettingsColumns.ts"

const getBankSettingsLogDataFields = (
  bankSettings: AssociationBankSettingsSecret,
): AssociationBankSettingsLogDataFields => {
  const { bankAccount, sumupAccount } = bankSettings
  return {
    bankAccountHolderName: bankAccount?.holderName ?? null,
    bankAccountIBAN: bankAccount?.iban ?? null,
    bankAccountBIC: bankAccount?.bic ?? null,
    sumupAccountMerchantCode: sumupAccount?.merchantCode ?? null,
    sumupAccountApiKey: sumupAccount?.apiKey ?? null,
  }
}

export interface UpdateAssociationBankSettingsInput {
  transaction: Transaction<Database>
  associationId: Association["id"]
  bankSettings: AssociationBankSettingsUpdate
  modifiedBy: User["id"] | null
}

export const updateAssociationBankSettings = async (
  input: UpdateAssociationBankSettingsInput,
): Promise<void> => {
  const { transaction, associationId, bankSettings, modifiedBy } = input
  const { bankAccount, sumupAccount } = bankSettings

  const bankSettingsStored = await getAssociationBankSettings({
    database: transaction,
    associationId,
    isLocked: true,
  })

  const sumupApiKey = sumupAccount?.apiKey ?? bankSettingsStored.sumupAccount?.apiKey
  if (sumupAccount != null && sumupApiKey == null) {
    throw new ORPCError("BAD_REQUEST", {
      message: `Association "${associationId}" has no SumUp API key to keep.`,
    })
  }
  const bankSettingsUpdated: AssociationBankSettingsSecret = {
    bankAccount,
    sumupAccount:
      sumupAccount == null || sumupApiKey == null
        ? null
        : { merchantCode: sumupAccount.merchantCode, apiKey: sumupApiKey },
  }

  await transaction
    .updateTable("Association")
    .set(getAssociationBankSettingsColumns(bankSettingsUpdated))
    .where("Association.id", "=", associationId)
    .executeTakeFirst()

  await insertLogDataUpdate({
    transaction,
    table: "Association",
    entities: [
      {
        entityId: associationId,
        oldData: getBankSettingsLogDataFields(bankSettingsStored),
        newData: getBankSettingsLogDataFields(bankSettingsUpdated),
      },
    ],
    modifiedBy,
  })
}
