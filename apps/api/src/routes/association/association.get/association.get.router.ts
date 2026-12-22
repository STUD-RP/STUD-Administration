import { ORPCError } from "@orpc/server"
import { expressionBuilder } from "kysely"
import { getManagedAssociationsCondition } from "../../../domain/Association/getManagedAssociationsCondition.ts"
import { authenticatedProcedure } from "../../../oRPC.ts"
import { database } from "../../../tools/database/database.ts"
import type { Database } from "../../../tools/database/types.ts"
import { getAssociationsQuery } from "../../../domain/Association/getAssociationsQuery.ts"

export const associationGetRouter = authenticatedProcedure.association.get.handler(
  async ({ input, context }) => {
    const { id } = input.params

    let associationQuery = getAssociationsQuery(database).where("Association.id", "=", id)
    const managedAssociationsCondition = getManagedAssociationsCondition({
      expression: expressionBuilder<Database, "Association">(),
      auth: context.auth,
    })
    if (managedAssociationsCondition != null) {
      associationQuery = associationQuery.where(managedAssociationsCondition)
    }

    const association = await associationQuery.executeTakeFirst()
    if (association == null) {
      throw new ORPCError("NOT_FOUND", { message: `Association "${id}" does not exist.` })
    }
    return association
  },
)
