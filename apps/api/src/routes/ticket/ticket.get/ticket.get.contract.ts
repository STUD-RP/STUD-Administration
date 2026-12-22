import { oc } from "@orpc/contract"
import { AuthHeadersZodObject } from "@repo/models/AuthUser"
import { TicketGetOutputZodObject, TicketZod } from "@repo/models/Ticket"
import * as z from "zod"

export const ticketGetContract = oc
  .route({
    method: "GET",
    path: "/ticket/{id}",
    tags: ["Ticket"],
    description:
      "Get a ticket and its messages, for an association the authenticated user manages.",
    inputStructure: "detailed",
  })
  .input(
    z.object({
      params: z.object({ id: TicketZod.id }),
      headers: AuthHeadersZodObject,
    }),
  )
  .output(TicketGetOutputZodObject)
