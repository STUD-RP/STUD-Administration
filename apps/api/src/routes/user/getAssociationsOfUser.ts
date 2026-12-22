import type { Association } from "@repo/models/Association"
import type { User } from "@repo/models/AuthUser"
import type { Transaction } from "kysely"
import type { Database } from "../../tools/database/types.ts"

export interface GetAssociationsOfUserInput {
  transaction: Transaction<Database>
  userId: User["id"]
}

export const getAssociationsOfUser = async (
  input: GetAssociationsOfUserInput,
): Promise<Array<Pick<Association, "id" | "slug">>> => {
  const { transaction, userId } = input
  return await transaction
    .selectFrom("UserAssociation")
    .innerJoin("Association", "Association.id", "UserAssociation.associationId")
    .select(["Association.id", "Association.slug"])
    .where("UserAssociation.userId", "=", userId)
    .execute()
}
