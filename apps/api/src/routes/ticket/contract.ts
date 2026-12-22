import { ticketAddMessageContract } from "./ticket.addMessage/ticket.addMessage.contract.ts"
import { ticketCreateContract } from "./ticket.create/ticket.create.contract.ts"
import { ticketGetContract } from "./ticket.get/ticket.get.contract.ts"
import { ticketGetFilterValuesContract } from "./ticket.getFilterValues/ticket.getFilterValues.contract.ts"
import { ticketSearchContract } from "./ticket.search/ticket.search.contract.ts"
import { ticketUpdateStatusContract } from "./ticket.updateStatus/ticket.updateStatus.contract.ts"

export const ticketContract = {
  search: ticketSearchContract,
  getFilterValues: ticketGetFilterValuesContract,
  get: ticketGetContract,
  create: ticketCreateContract,
  addMessage: ticketAddMessageContract,
  updateStatus: ticketUpdateStatusContract,
}
