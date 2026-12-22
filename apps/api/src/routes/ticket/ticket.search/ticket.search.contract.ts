import { oc } from "@orpc/contract"
import { AuthHeadersZodObject } from "@repo/models/AuthUser"
import { TicketSearchOutputZodObject, TicketSearchQueryZodObject } from "@repo/models/Ticket"
import * as z from "zod"

export const ticketSearchContract = oc
  .route({
    method: "GET",
    path: "/ticket/search",
    tags: ["Ticket"],
    description: "Search the tickets of the associations the authenticated user manages.",
    inputStructure: "detailed",
  })
  .input(
    z.object({
      headers: AuthHeadersZodObject,
      query: TicketSearchQueryZodObject,
    }),
  )
  .output(TicketSearchOutputZodObject)
