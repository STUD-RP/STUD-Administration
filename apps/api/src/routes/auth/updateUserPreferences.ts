import type { User } from "@repo/models/AuthUser"
import type { Transaction, Updateable } from "kysely"
import { insertLogDataUpdate } from "../../domain/LogData/insertLogDataUpdate.ts"
import type { Database } from "../../tools/database/types.ts"

export type UserPreferences = Pick<
  Updateable<Database["User"]>,
  "i18nLocale" | "timezone" | "timezoneAutoDetected" | "theme"
>

export interface UpdateUserPreferencesInput {
  transaction: Transaction<Database>
  userId: User["id"]
  preferences: UserPreferences
}

export const updateUserPreferences = async (input: UpdateUserPreferencesInput): Promise<void> => {
  const { transaction, userId, preferences } = input

  const user = await transaction
    .selectFrom("User")
    .select(["User.i18nLocale", "User.timezone", "User.timezoneAutoDetected", "User.theme"])
    .where("User.id", "=", userId)
    .forNoKeyUpdate()
    .executeTakeFirstOrThrow()

  await transaction
    .updateTable("User")
    .set(preferences)
    .where("User.id", "=", userId)
    .executeTakeFirst()

  await insertLogDataUpdate({
    transaction,
    table: "User",
    entities: [{ entityId: userId, oldData: user, newData: preferences }],
    modifiedBy: userId,
  })
}
