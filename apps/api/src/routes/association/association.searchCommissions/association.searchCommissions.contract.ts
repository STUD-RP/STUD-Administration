import { oc } from "@orpc/contract"
import { AuthHeadersZodObject } from "@repo/models/AuthUser"
import {
  CommissionSearchInputZodObject,
  CommissionSearchOutputZodObject,
} from "@repo/models/Payment"
import * as z from "zod"

export const associationSearchCommissionsContract = oc
  .route({
    method: "GET",
    path: "/association/commissions/search",
    tags: ["Association"],
    description:
      "Search the commissions over a year of the associations the authenticated user manages.",
    inputStructure: "detailed",
  })
  .input(
    z.object({
      headers: AuthHeadersZodObject,
      query: CommissionSearchInputZodObject,
    }),
  )
  .output(CommissionSearchOutputZodObject)
