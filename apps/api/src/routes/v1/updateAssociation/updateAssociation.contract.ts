import { oc } from "@orpc/contract"
import { AssociationUpdateV1ZodObject, AssociationV1ZodObject } from "@repo/models/AssociationV1"
import * as z from "zod"
import { AssociationParamsV1ZodObject } from "../AssociationParamsV1.ts"

export const updateAssociationContract = oc
  .route({
    method: "PATCH",
    path: "/v1/associations/{association}",
    description: "Update an association, for its board and the team of STUD'RP.",
    inputStructure: "detailed",
  })
  .input(z.object({ params: AssociationParamsV1ZodObject, body: AssociationUpdateV1ZodObject }))
  .output(AssociationV1ZodObject)
