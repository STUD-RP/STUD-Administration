import { oc } from "@orpc/contract"
import { TicketCreateV1ZodObject, TicketV1ZodObject } from "@repo/models/TicketV1"
import * as z from "zod"
import { AssociationParamsV1ZodObject } from "../AssociationParamsV1.ts"

export const createTicketContract = oc
  .route({
    method: "POST",
    path: "/v1/associations/{association}/tickets",
    successStatus: 201,
    description: "Open a ticket, for the board of the association.",
    inputStructure: "detailed",
  })
  .input(z.object({ params: AssociationParamsV1ZodObject, body: TicketCreateV1ZodObject }))
  .output(TicketV1ZodObject)
