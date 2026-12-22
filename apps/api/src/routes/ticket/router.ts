import { ticketAddMessageRouter } from "./ticket.addMessage/ticket.addMessage.router.ts"
import { ticketCreateRouter } from "./ticket.create/ticket.create.router.ts"
import { ticketGetRouter } from "./ticket.get/ticket.get.router.ts"
import { ticketGetFilterValuesRouter } from "./ticket.getFilterValues/ticket.getFilterValues.router.ts"
import { ticketSearchRouter } from "./ticket.search/ticket.search.router.ts"
import { ticketUpdateStatusRouter } from "./ticket.updateStatus/ticket.updateStatus.router.ts"

export const ticketRouter = {
  search: ticketSearchRouter,
  getFilterValues: ticketGetFilterValuesRouter,
  get: ticketGetRouter,
  create: ticketCreateRouter,
  addMessage: ticketAddMessageRouter,
  updateStatus: ticketUpdateStatusRouter,
}
