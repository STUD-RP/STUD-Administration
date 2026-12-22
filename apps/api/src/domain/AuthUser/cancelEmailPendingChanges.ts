import type { Email } from "@repo/models/Entity"
import type { Transaction } from "kysely"
import type { Database } from "../../tools/database/types.ts"

export interface CancelEmailPendingChangesInput {
  transaction: Transaction<Database>
  email: Email
}

/**
 * Nobody reserves an email they have not verified. A user without any verified email keeps their pending one, their only address.
 */
export const cancelEmailPendingChanges = async (
  input: CancelEmailPendingChangesInput,
): Promise<void> => {
  const { transaction, email } = input
  await transaction
    .updateTable("User")
    .set({
      emailPending: null,
      emailPendingToken: null,
      emailPendingTokenExpirationDate: null,
    })
    .where("User.emailPending", "=", email)
    .where("User.email", "is not", null)
    .execute()
}
