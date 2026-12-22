import { ORPCError } from "@orpc/server"
import type { Transaction } from "kysely"
import type { Database } from "../../tools/database/types.ts"
import type { GetAuthOutput } from "./getAuth.ts"

export interface LockAuthInput {
  transaction: Transaction<Database>
  auth: NonNullable<GetAuthOutput>
}

/**
 * Reads the role of the authenticated user again, and locks it with their associations until the transaction ends.
 */
export const lockAuth = async (input: LockAuthInput): Promise<NonNullable<GetAuthOutput>> => {
  const { transaction, auth } = input
  const user = await transaction
    .selectFrom("User")
    .select("User.role")
    .where("User.id", "=", auth.userId)
    .forShare()
    .executeTakeFirst()
  if (user == null) {
    throw new ORPCError("UNAUTHORIZED")
  }
  return { ...auth, role: user.role }
}
