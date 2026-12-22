import { oc } from "@orpc/contract"
import { AuthHeadersZodObject } from "@repo/models/AuthUser"
import { TicketCreateInputZodObject, TicketCreateOutputZodObject } from "@repo/models/Ticket"
import * as z from "zod"

export const ticketCreateContract = oc
  .route({
    method: "POST",
    path: "/ticket",
    tags: ["Ticket"],
    description: "Open a ticket for an association the authenticated user manages.",
    inputStructure: "detailed",
  })
  .input(
    z.object({
      headers: AuthHeadersZodObject,
      body: TicketCreateInputZodObject,
    }),
  )
  .output(TicketCreateOutputZodObject)
