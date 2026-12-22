import { oc } from "@orpc/contract"
import { AssociationSubscriptionZodObject, AssociationZod } from "@repo/models/Association"
import { AuthHeadersZodObject } from "@repo/models/AuthUser"
import * as z from "zod"

export const associationUpdateSubscriptionContract = oc
  .route({
    method: "PUT",
    path: "/association/{id}/subscription",
    tags: ["Association"],
    description: "Update the subscription of an association, for a super administrator.",
    inputStructure: "detailed",
  })
  .input(
    z.object({
      params: z.object({
        id: AssociationZod.id,
      }),
      body: AssociationSubscriptionZodObject,
      headers: AuthHeadersZodObject,
    }),
  )
