import { oc } from "@orpc/contract"
import { TicketUpdateV1ZodObject, TicketV1ZodObject } from "@repo/models/TicketV1"
import * as z from "zod"
import { TicketParamsV1ZodObject } from "../TicketParamsV1.ts"

export const updateTicketContract = oc
  .route({
    method: "PATCH",
    path: "/v1/associations/{association}/tickets/{ticketId}",
    description: "Change the status of a ticket, for the team of STUD'RP.",
    inputStructure: "detailed",
  })
  .input(z.object({ params: TicketParamsV1ZodObject, body: TicketUpdateV1ZodObject }))
  .output(TicketV1ZodObject)
