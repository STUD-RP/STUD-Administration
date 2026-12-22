import { ORPCError } from "@orpc/server"
import type { User } from "@repo/models/AuthUser"
import type { Transaction } from "kysely"
import type { Database } from "../../tools/database/types.ts"

export interface AssertSuperAdministratorInput {
  transaction: Transaction<Database>
  userId: User["id"]

  /** What the user may not do, completing `Only a "superAdministrator"`. */
  action: string
}

/**
 * Locks the user, so their role stays the same until the transaction ends.
 */
export const assertSuperAdministrator = async (
  input: AssertSuperAdministratorInput,
): Promise<void> => {
  const { transaction, userId, action } = input
  const user = await transaction
    .selectFrom("User")
    .select("User.role")
    .where("User.id", "=", userId)
    .forShare()
    .executeTakeFirst()
  if (user?.role !== "superAdministrator") {
    throw new ORPCError("FORBIDDEN", { message: `Only a "superAdministrator" ${action}.` })
  }
}
