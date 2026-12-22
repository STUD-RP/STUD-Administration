import { oc } from "@orpc/contract"
import { TicketV1ZodObject } from "@repo/models/TicketV1"
import * as z from "zod"
import { TicketParamsV1ZodObject } from "../TicketParamsV1.ts"

export const getTicketContract = oc
  .route({
    method: "GET",
    path: "/v1/associations/{association}/tickets/{ticketId}",
    description:
      "Get a ticket and its messages, for the board of the association and the team of STUD'RP.",
    inputStructure: "detailed",
  })
  .input(z.object({ params: TicketParamsV1ZodObject }))
  .output(TicketV1ZodObject)
