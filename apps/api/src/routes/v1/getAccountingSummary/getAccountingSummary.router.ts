import { ORPCError } from "@orpc/server"
import { getAccountingPeriodFromV1, getAccountingSummaryV1 } from "@repo/models/AccountingEntryV1"
import { getAccountingSummariesQuery } from "../../../domain/AccountingEntry/getAccountingSummariesQuery.ts"
import { database } from "../../../tools/database/database.ts"
import { requireAccess, v1Procedure } from "../procedures.ts"

export const getAccountingSummaryRouter = v1Procedure
  .use(requireAccess("BUREAU", "STUDRP_ADMIN"))
  .getAccountingSummary.handler(async ({ input }) => {
    const { association } = input.params

    const summary = await getAccountingSummariesQuery({
      database,
      ...getAccountingPeriodFromV1(input.query),
    })
      .where("Association.slug", "=", association)
      .executeTakeFirst()
    if (summary == null) {
      throw new ORPCError("NOT_FOUND", { message: `Association "${association}" does not exist.` })
    }
    return getAccountingSummaryV1(summary)
  })
