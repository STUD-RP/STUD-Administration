import type { User } from "@repo/models/AuthUser"
import type { Entity } from "@repo/models/Entity"
import type { Ticket } from "@repo/models/Ticket"
import { insertLogDataUpdate } from "../LogData/insertLogDataUpdate.ts"
import type { LockTicketInput } from "./lockTicket.ts"
import { lockTicket } from "./lockTicket.ts"
import { publishTicket } from "./publishTicket.ts"

export interface UpdateTicketStatusInput extends LockTicketInput {
  status: Ticket["status"]
  modifiedBy: User["id"] | null

  /** The request of another service, `null` for the administration app. */
  requestId: Entity["id"] | null
  now: Date
}

export const updateTicketStatus = async (input: UpdateTicketStatusInput): Promise<void> => {
  const { transaction, ticketId, associationCondition, status, modifiedBy, requestId, now } = input

  const ticket = await lockTicket({ transaction, ticketId, associationCondition })
  if (ticket.status === status) {
    return
  }

  await transaction
    .updateTable("Ticket")
    .set({ status })
    .where("Ticket.id", "=", ticketId)
    .executeTakeFirst()
  await insertLogDataUpdate({
    transaction,
    table: "Ticket",
    entities: [{ entityId: ticketId, oldData: { status: ticket.status }, newData: { status } }],
    modifiedBy,
  })

  const lastMessage = await transaction
    .selectFrom("TicketMessage")
    .select("TicketMessage.body")
    .where("TicketMessage.ticketId", "=", ticketId)
    .orderBy("TicketMessage.sentAt", "desc")
    .orderBy("TicketMessage.id", "desc")
    .limit(1)
    .executeTakeFirstOrThrow()
  await publishTicket({ transaction, ticket: { ...ticket, status }, lastMessage, requestId, now })
}
