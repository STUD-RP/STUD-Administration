import { ORPCError } from "@orpc/server"
import { getCommissionSummaryV1 } from "@repo/models/PaymentV1"
import { getCommissionSummariesQuery } from "../../../domain/Payment/getCommissionSummariesQuery.ts"
import { database } from "../../../tools/database/database.ts"
import { requireAccess, v1Procedure } from "../procedures.ts"

export const getCommissionSummaryRouter = v1Procedure
  .use(requireAccess("BUREAU", "STUDRP_ADMIN"))
  .getCommissionSummary.handler(async ({ input }) => {
    const { association } = input.params
    const { year } = input.query

    const summary = await getCommissionSummariesQuery({ database, year })
      .where("Association.slug", "=", association)
      .executeTakeFirst()
    if (summary == null) {
      throw new ORPCError("NOT_FOUND", { message: `Association "${association}" does not exist.` })
    }
    return getCommissionSummaryV1({ ...summary, year })
  })
