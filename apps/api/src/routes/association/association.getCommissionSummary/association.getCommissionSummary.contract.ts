import { oc } from "@orpc/contract"
import { AssociationZod } from "@repo/models/Association"
import { AuthHeadersZodObject } from "@repo/models/AuthUser"
import { CommissionSummaryInputZodObject, CommissionSummaryZodObject } from "@repo/models/Payment"
import * as z from "zod"

export const associationGetCommissionSummaryContract = oc
  .route({
    method: "GET",
    path: "/association/{id}/commissions",
    tags: ["Association"],
    description:
      "Get the commissions over a year of an association the authenticated user manages.",
    inputStructure: "detailed",
  })
  .input(
    z.object({
      params: z.object({
        id: AssociationZod.id,
      }),
      headers: AuthHeadersZodObject,
      query: CommissionSummaryInputZodObject,
    }),
  )
  .output(CommissionSummaryZodObject)
