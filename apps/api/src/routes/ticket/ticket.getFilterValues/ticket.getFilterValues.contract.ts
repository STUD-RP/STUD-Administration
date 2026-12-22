import { oc } from "@orpc/contract"
import { AuthHeadersZodObject } from "@repo/models/AuthUser"
import { TicketFilterValuesQueryZodObject, TicketFilterValuesZodObject } from "@repo/models/Ticket"
import * as z from "zod"

export const ticketGetFilterValuesContract = oc
  .route({
    method: "GET",
    path: "/ticket/filter-values",
    tags: ["Ticket"],
    description: "Search the associations the authenticated user reads and opens tickets for.",
    inputStructure: "detailed",
  })
  .input(
    z.object({
      headers: AuthHeadersZodObject,
      query: TicketFilterValuesQueryZodObject,
    }),
  )
  .output(TicketFilterValuesZodObject)
