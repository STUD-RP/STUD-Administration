import { oc } from "@orpc/contract"
import { AccountingPeriodZodObject, AccountingSummaryZodObject } from "@repo/models/AccountingEntry"
import { AssociationZod } from "@repo/models/Association"
import { AuthHeadersZodObject } from "@repo/models/AuthUser"
import * as z from "zod"

export const associationGetAccountingSummaryContract = oc
  .route({
    method: "GET",
    path: "/association/{id}/accounting-summary",
    tags: ["Association"],
    description:
      "Get the totals of each accounting journal over a period, of an association the authenticated user manages.",
    inputStructure: "detailed",
  })
  .input(
    z.object({
      params: z.object({
        id: AssociationZod.id,
      }),
      headers: AuthHeadersZodObject,
      query: AccountingPeriodZodObject,
    }),
  )
  .output(AccountingSummaryZodObject)
