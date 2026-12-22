import type { User } from "@repo/models/AuthUser"
import { EntityZod } from "@repo/models/Entity"
import { database } from "../../tools/database/database.ts"
import type { Caller } from "./getCaller.ts"

/**
 * The local user behind the caller. `null` for a service, and for a person who never signed in to the administration app.
 */
export const getModifiedBy = async (caller: Caller): Promise<User["id"] | null> => {
  const { data: userId } = EntityZod.id.safeParse(caller.id)
  if (userId == null) {
    return null
  }
  const user = await database
    .selectFrom("User")
    .select("User.id")
    .where("User.id", "=", userId)
    .executeTakeFirst()
  return user?.id ?? null
}
