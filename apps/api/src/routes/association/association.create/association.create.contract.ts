import { oc } from "@orpc/contract"
import {
  AssociationCreateOutputZodObject,
  AssociationEditableZodObject,
} from "@repo/models/Association"
import { AuthHeadersZodObject } from "@repo/models/AuthUser"
import * as z from "zod"

export const associationCreateContract = oc
  .route({
    method: "POST",
    path: "/association",
    tags: ["Association"],
    description: "Create an association, for a super administrator.",
    inputStructure: "detailed",
  })
  .input(
    z.object({
      body: AssociationEditableZodObject,
      headers: AuthHeadersZodObject,
    }),
  )
  .output(AssociationCreateOutputZodObject)
