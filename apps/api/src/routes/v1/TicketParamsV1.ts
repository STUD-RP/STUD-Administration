import { TicketV1ZodObject } from "@repo/models/TicketV1"
import { AssociationParamsV1ZodObject } from "./AssociationParamsV1.ts"

export const TicketParamsV1ZodObject = AssociationParamsV1ZodObject.extend({
  ticketId: TicketV1ZodObject.shape.ticketId,
})
