import type { Association } from "@repo/models/Association"
import type { AssociationBankSettingsMaskedV1 } from "@repo/models/AssociationV1"
import { getAssociationBankSettingsMaskedV1 } from "@repo/models/AssociationV1"
import { ASSOCIATION_BANK_SETTINGS_LOG_DATA_FIELDS } from "@repo/models/LogData"
import { getAssociationBankSettings } from "../../domain/Association/getAssociationBankSettings.ts"
import { database } from "../../tools/database/database.ts"

export const getBankSettingsMasked = async (
  associationId: Association["id"],
): Promise<AssociationBankSettingsMaskedV1> => {
  const [bankSettings, { updatedAt }] = await Promise.all([
    getAssociationBankSettings({ database, associationId, isLocked: false }),
    database
      .selectFrom("LogData")
      .select((expression) => {
        return expression.fn.max("LogData.modifiedAt").as("updatedAt")
      })
      .where("LogData.table", "=", "Association")
      .where("LogData.entityId", "=", associationId)
      .where("LogData.field", "in", ASSOCIATION_BANK_SETTINGS_LOG_DATA_FIELDS)
      .executeTakeFirstOrThrow(),
  ])
  return getAssociationBankSettingsMaskedV1({ ...bankSettings, updatedAt })
}
