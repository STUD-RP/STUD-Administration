import { oc } from "@orpc/contract"
import { AssociationEditableZodObject, AssociationZod } from "@repo/models/Association"
import { AuthHeadersZodObject } from "@repo/models/AuthUser"
import * as z from "zod"

export const associationUpdateContract = oc
  .route({
    method: "PUT",
    path: "/association/{id}",
    tags: ["Association"],
    description: "Update an association the authenticated user manages.",
    inputStructure: "detailed",
  })
  .input(
    z.object({
      params: z.object({
        id: AssociationZod.id,
      }),
      body: AssociationEditableZodObject,
      headers: AuthHeadersZodObject,
    }),
  )
