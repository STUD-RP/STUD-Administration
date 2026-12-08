import { oc } from "@orpc/contract"
import { AssociationSearchOutputZodObject } from "@repo/models/Association"
import { AuthHeadersZodObject } from "@repo/models/AuthUser"
import * as z from "zod"

export const associationSearchContract = oc
  .route({
    method: "GET",
    path: "/association/search",
    tags: ["Association"],
    description: "Search the associations the authenticated user manages.",
    inputStructure: "detailed",
  })
  .input(
    z.object({
      headers: AuthHeadersZodObject,
    }),
  )
  .output(AssociationSearchOutputZodObject)
