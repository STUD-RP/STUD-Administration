import { oc } from "@orpc/contract"
import { TicketPageV1ZodObject, TicketSearchQueryV1ZodObject } from "@repo/models/TicketV1"
import * as z from "zod"
import { AssociationParamsV1ZodObject } from "../AssociationParamsV1.ts"

export const listTicketsContract = oc
  .route({
    method: "GET",
    path: "/v1/associations/{association}/tickets",
    description: "List the tickets of an association, for its board and the team of STUD'RP.",
    inputStructure: "detailed",
  })
  .input(z.object({ params: AssociationParamsV1ZodObject, query: TicketSearchQueryV1ZodObject }))
  .output(TicketPageV1ZodObject)
