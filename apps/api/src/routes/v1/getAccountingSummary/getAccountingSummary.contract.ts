import { oc } from "@orpc/contract"
import { AccountingSummaryV1ZodObject, PeriodV1ZodObject } from "@repo/models/AccountingEntryV1"
import * as z from "zod"
import { AssociationParamsV1ZodObject } from "../AssociationParamsV1.ts"

export const getAccountingSummaryContract = oc
  .route({
    method: "GET",
    path: "/v1/associations/{association}/accounting-summary",
    description:
      "Get the totals of each accounting journal of an association over a period, for its board and the team of STUD'RP.",
    inputStructure: "detailed",
  })
  .input(z.object({ params: AssociationParamsV1ZodObject, query: PeriodV1ZodObject }))
  .output(AccountingSummaryV1ZodObject)
