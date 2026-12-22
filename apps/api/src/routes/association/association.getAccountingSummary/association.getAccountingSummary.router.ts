import { ORPCError } from "@orpc/server"
import { expressionBuilder } from "kysely"
import { getAccountingSummariesQuery } from "../../../domain/AccountingEntry/getAccountingSummariesQuery.ts"
import { getManagedAssociationsCondition } from "../../../domain/Association/getManagedAssociationsCondition.ts"
import { authenticatedProcedure } from "../../../oRPC.ts"
import { database } from "../../../tools/database/database.ts"
import type { Database } from "../../../tools/database/types.ts"

export const associationGetAccountingSummaryRouter =
  authenticatedProcedure.association.getAccountingSummary.handler(async ({ input, context }) => {
    const { id } = input.params

    let summaryQuery = getAccountingSummariesQuery({ database, ...input.query }).where(
      "Association.id",
      "=",
      id,
    )
    const managedAssociationsCondition = getManagedAssociationsCondition({
      expression: expressionBuilder<Database, "Association">(),
      auth: context.auth,
    })
    if (managedAssociationsCondition != null) {
      summaryQuery = summaryQuery.where(managedAssociationsCondition)
    }

    const summary = await summaryQuery.executeTakeFirst()
    if (summary == null) {
      throw new ORPCError("NOT_FOUND", { message: `Association "${id}" does not exist.` })
    }
    return summary
  })
