import { oc } from "@orpc/contract"
import { CommissionSummaryInputZodObject } from "@repo/models/Payment"
import { CommissionSummaryV1ZodObject } from "@repo/models/PaymentV1"
import * as z from "zod"
import { AssociationParamsV1ZodObject } from "../AssociationParamsV1.ts"

export const getCommissionSummaryContract = oc
  .route({
    method: "GET",
    path: "/v1/associations/{association}/commissions",
    description:
      "Get the commissions of an association over a year, for its board and the team of STUD'RP.",
    inputStructure: "detailed",
  })
  .input(z.object({ params: AssociationParamsV1ZodObject, query: CommissionSummaryInputZodObject }))
  .output(CommissionSummaryV1ZodObject)
