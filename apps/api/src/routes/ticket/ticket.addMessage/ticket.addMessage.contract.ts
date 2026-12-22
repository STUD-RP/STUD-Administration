import { oc } from "@orpc/contract"
import { AuthHeadersZodObject } from "@repo/models/AuthUser"
import { TicketMessageCreateZodObject, TicketZod } from "@repo/models/Ticket"
import * as z from "zod"

export const ticketAddMessageContract = oc
  .route({
    method: "POST",
    path: "/ticket/{id}/message",
    tags: ["Ticket"],
    description: "Answer a ticket of an association the authenticated user manages.",
    inputStructure: "detailed",
  })
  .input(
    z.object({
      params: z.object({ id: TicketZod.id }),
      headers: AuthHeadersZodObject,
      body: TicketMessageCreateZodObject,
    }),
  )
