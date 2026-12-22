import type { Entity } from "@repo/models/Entity"
import type { TicketAuthor, TicketMessageCreate, TicketMessageZodObject } from "@repo/models/Ticket"
import type * as z from "zod"
import { getTicketAuthorExpression } from "./getTicketAuthorExpression.ts"
import type { LockTicketInput } from "./lockTicket.ts"
import { lockTicket } from "./lockTicket.ts"
import { publishTicket } from "./publishTicket.ts"

export interface AddTicketMessageInput extends LockTicketInput {
  message: TicketMessageCreate
  authorId: TicketAuthor["id"]

  /** The request of another service, `null` for the administration app. */
  requestId: Entity["id"] | null
  now: Date
}

/** The status stays the same, whoever answers. */
export const addTicketMessage = async (
  input: AddTicketMessageInput,
): Promise<z.input<typeof TicketMessageZodObject>> => {
  const { transaction, ticketId, associationCondition, message, authorId, requestId, now } = input

  const ticket = await lockTicket({
    transaction,
    ticketId,
    associationCondition,
  })

  const messageAdded = await transaction
    .insertInto("TicketMessage")
    .values({ ticketId, authorId, body: message.body, sentAt: now })
    .returning([
      "TicketMessage.id",
      getTicketAuthorExpression("TicketMessage").as("author"),
      "TicketMessage.body",
      "TicketMessage.sentAt",
    ])
    .executeTakeFirstOrThrow()

  await publishTicket({ transaction, ticket, lastMessage: message, requestId, now })
  return messageAdded
}
