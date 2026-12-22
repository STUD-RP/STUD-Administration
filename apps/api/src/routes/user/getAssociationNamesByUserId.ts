import type { User } from "@repo/models/AuthUser"
import type { LogDataFields } from "@repo/models/LogData"
import type { Transaction } from "kysely"
import type { Database } from "../../tools/database/types.ts"

export interface GetAssociationNamesByUserIdInput {
  transaction: Transaction<Database>
  userIds: Array<User["id"]>
}

/**
 * A user without any association is missing from the result.
 */
export const getAssociationNamesByUserId = async (
  input: GetAssociationNamesByUserIdInput,
): Promise<Map<User["id"], LogDataFields["User"]["associations"]>> => {
  const { transaction, userIds } = input
  const users = await transaction
    .selectFrom("UserAssociation")
    .innerJoin("Association", "Association.id", "UserAssociation.associationId")
    .select((expression) => {
      return [
        "UserAssociation.userId",
        expression.fn
          .agg<string[]>("array_agg", ["Association.name"])
          .orderBy("Association.name", "asc")
          .as("associationNames"),
      ]
    })
    .where("UserAssociation.userId", "in", userIds)
    .groupBy("UserAssociation.userId")
    .execute()
  return new Map(
    users.map((user) => {
      return [user.userId, user.associationNames]
    }),
  )
}
