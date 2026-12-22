import { oc } from "@orpc/contract"
import { AssociationZod, AssociationZodObject } from "@repo/models/Association"
import { AuthHeadersZodObject } from "@repo/models/AuthUser"
import * as z from "zod"

export const associationGetContract = oc
  .route({
    method: "GET",
    path: "/association/{id}",
    tags: ["Association"],
    description: "Get an association the authenticated user manages.",
    inputStructure: "detailed",
  })
  .input(
    z.object({
      params: z.object({
        id: AssociationZod.id,
      }),
      headers: AuthHeadersZodObject,
    }),
  )
  .output(AssociationZodObject)
