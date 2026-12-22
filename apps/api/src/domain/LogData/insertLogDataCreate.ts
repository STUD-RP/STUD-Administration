import type { User } from "@repo/models/AuthUser"
import type { LogDataScope } from "@repo/models/LogData"
import type { Transaction } from "kysely"
import type { Database } from "../../tools/database/types.ts"

export interface InsertLogDataCreateInput {
  transaction: Transaction<Database>
  table: LogDataScope["entityTable"]
  entityId: LogDataScope["entityId"]
  modifiedBy: User["id"] | null
}

export const insertLogDataCreate = async (input: InsertLogDataCreateInput): Promise<void> => {
  const { transaction, table, entityId, modifiedBy } = input
  await transaction
    .insertInto("LogData")
    .values({ table, entityId, action: "create", modifiedBy })
    .executeTakeFirst()
}
