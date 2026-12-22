import { ORPCError } from "@orpc/server"
import type { AssociationSummary } from "@repo/models/Association"
import type { UserUpdate } from "@repo/models/AuthUser"
import { deduplicate } from "@repo/utils/array"
import type { Transaction } from "kysely"
import type { Database } from "../../tools/database/types.ts"

export interface LockAssociationsInput {
  transaction: Transaction<Database>
  associationIds: UserUpdate["associationIds"]
}

export const lockAssociations = async (
  input: LockAssociationsInput,
): Promise<AssociationSummary[]> => {
  const { transaction } = input
  const associationIds = deduplicate(input.associationIds)
  if (associationIds.length <= 0) {
    return []
  }
  const associations = await transaction
    .selectFrom("Association")
    .select(["Association.id", "Association.name"])
    .where("Association.id", "in", associationIds)
    .orderBy("Association.name", "asc")
    .forKeyShare()
    .execute()
  if (associations.length !== associationIds.length) {
    throw new ORPCError("NOT_FOUND", {
      message: "At least one association does not exist.",
    })
  }
  return associations
}
