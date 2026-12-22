import { oc } from "@orpc/contract"
import { AuthHeadersZodObject } from "@repo/models/AuthUser"
import { TicketUpdateStatusZodObject, TicketZod } from "@repo/models/Ticket"
import * as z from "zod"

export const ticketUpdateStatusContract = oc
  .route({
    method: "PUT",
    path: "/ticket/{id}/status",
    tags: ["Ticket"],
    description: "Change the status of a ticket, for a super administrator.",
    inputStructure: "detailed",
  })
  .input(
    z.object({
      params: z.object({ id: TicketZod.id }),
      headers: AuthHeadersZodObject,
      body: TicketUpdateStatusZodObject,
    }),
  )
