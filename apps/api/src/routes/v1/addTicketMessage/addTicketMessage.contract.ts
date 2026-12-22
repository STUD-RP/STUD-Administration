import { oc } from "@orpc/contract"
import { TicketMessageCreateV1ZodObject, TicketMessageV1ZodObject } from "@repo/models/TicketV1"
import * as z from "zod"
import { TicketParamsV1ZodObject } from "../TicketParamsV1.ts"

export const addTicketMessageContract = oc
  .route({
    method: "POST",
    path: "/v1/associations/{association}/tickets/{ticketId}/messages",
    successStatus: 201,
    description: "Answer a ticket, for the board of the association and the team of STUD'RP.",
    inputStructure: "detailed",
  })
  .input(z.object({ params: TicketParamsV1ZodObject, body: TicketMessageCreateV1ZodObject }))
  .output(TicketMessageV1ZodObject)
