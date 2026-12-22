import { oc } from "@orpc/contract"
import { AssociationCreateV1ZodObject, AssociationV1ZodObject } from "@repo/models/AssociationV1"
import * as z from "zod"

export const createAssociationContract = oc
  .route({
    method: "POST",
    path: "/v1/associations",
    description: "Create an association, for the team of STUD'RP.",
    inputStructure: "detailed",
    outputStructure: "detailed",
    successStatus: 201,
  })
  .input(z.object({ body: AssociationCreateV1ZodObject }))
  .output(
    z.object({
      headers: z.object({ location: z.string() }),
      body: AssociationV1ZodObject,
    }),
  )
