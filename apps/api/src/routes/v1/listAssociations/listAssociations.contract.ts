import { oc } from "@orpc/contract"
import { AssociationPageV1ZodObject, PaginationInputV1ZodObject } from "@repo/models/AssociationV1"
import * as z from "zod"

export const listAssociationsContract = oc
  .route({
    method: "GET",
    path: "/v1/associations",
    description: "List the associations, for the team of STUD'RP.",
    inputStructure: "detailed",
  })
  .input(z.object({ query: PaginationInputV1ZodObject }))
  .output(AssociationPageV1ZodObject)
