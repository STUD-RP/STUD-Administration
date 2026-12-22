import { oc } from "@orpc/contract"
import { AssociationV1ZodObject } from "@repo/models/AssociationV1"
import * as z from "zod"
import { AssociationParamsV1ZodObject } from "../AssociationParamsV1.ts"

export const getAssociationContract = oc
  .route({
    method: "GET",
    path: "/v1/associations/{association}",
    description: "Get an association, for its members and every service.",
    inputStructure: "detailed",
  })
  .input(z.object({ params: AssociationParamsV1ZodObject }))
  .output(AssociationV1ZodObject)
