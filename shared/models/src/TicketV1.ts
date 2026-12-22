import { truncate } from "@repo/utils/string"
import * as z from "zod"
import { PaginationInputV1ZodObject, PaginationV1ZodObject } from "./AssociationV1.ts"
import type {
  Ticket,
  TicketAuthor,
  TicketCategory,
  TicketCreate,
  TicketGetOutputZodObject,
  TicketMessage,
  TicketMessageZodObject,
  TicketPriority,
  TicketStatus,
} from "./Ticket.ts"
import { TICKET_PRIORITY_DEFAULT, TicketMessageZod, TicketZod } from "./Ticket.ts"

/**
 * The contract between the services decides every shape of this file.
 *
 * @see https://github.com/STUD-RP/api-gateway/blob/main/contracts/admin.openapi.yaml
 */
export const TicketStatusV1Zod = z.enum(["OPEN", "IN_PROGRESS", "WAITING_CUSTOMER", "RESOLVED"])
export type TicketStatusV1 = z.infer<typeof TicketStatusV1Zod>
export const TICKET_STATUS_BY_STATUS_V1 = {
  OPEN: "open",
  IN_PROGRESS: "inProgress",
  WAITING_CUSTOMER: "waitingCustomer",
  RESOLVED: "resolved",
} as const satisfies Record<TicketStatusV1, TicketStatus>
const TICKET_STATUS_V1_BY_STATUS = {
  open: "OPEN",
  inProgress: "IN_PROGRESS",
  waitingCustomer: "WAITING_CUSTOMER",
  resolved: "RESOLVED",
} as const satisfies Record<TicketStatus, TicketStatusV1>

export const TicketCategoryV1Zod = z.enum(["PAYMENT", "ACCOUNTING", "ACCESS", "BUG", "OTHER"])
export type TicketCategoryV1 = z.infer<typeof TicketCategoryV1Zod>
const TICKET_CATEGORY_BY_CATEGORY_V1 = {
  PAYMENT: "payment",
  ACCOUNTING: "accounting",
  ACCESS: "access",
  BUG: "bug",
  OTHER: "other",
} as const satisfies Record<TicketCategoryV1, TicketCategory>
const TICKET_CATEGORY_V1_BY_CATEGORY = {
  payment: "PAYMENT",
  accounting: "ACCOUNTING",
  access: "ACCESS",
  bug: "BUG",
  other: "OTHER",
} as const satisfies Record<TicketCategory, TicketCategoryV1>

export const TicketPriorityV1Zod = z.enum(["LOW", "NORMAL", "HIGH"])
export type TicketPriorityV1 = z.infer<typeof TicketPriorityV1Zod>
const TICKET_PRIORITY_BY_PRIORITY_V1 = {
  LOW: "low",
  NORMAL: "normal",
  HIGH: "high",
} as const satisfies Record<TicketPriorityV1, TicketPriority>
const TICKET_PRIORITY_V1_BY_PRIORITY = {
  low: "LOW",
  normal: "NORMAL",
  high: "HIGH",
} as const satisfies Record<TicketPriority, TicketPriorityV1>

export const TicketMessageV1ZodObject = z.object({
  author: z.string(),
  body: TicketMessageZod.body,
  sentAt: TicketMessageZod.sentAt,
})
export type TicketMessageV1 = z.infer<typeof TicketMessageV1ZodObject>

/** The other services know a user by their email, and anybody else by their identifier. */
const getTicketAuthorV1 = (author: TicketAuthor): string => {
  return author.user?.email ?? author.id
}

export const getTicketMessageV1 = (
  message: z.input<typeof TicketMessageZodObject>,
): TicketMessageV1 => {
  const { author, body, sentAt } = message
  return { author: getTicketAuthorV1(author), body, sentAt: new Date(sentAt) }
}

export const TicketV1ZodObject = z.object({
  ticketId: TicketZod.id,
  subject: TicketZod.subject,
  category: TicketCategoryV1Zod,
  priority: TicketPriorityV1Zod,
  status: TicketStatusV1Zod,
  createdBy: z.string(),
  createdAt: TicketZod.createdAt,
  messages: z.array(TicketMessageV1ZodObject),
})
export type TicketV1 = z.infer<typeof TicketV1ZodObject>

export const getTicketV1 = (ticket: z.input<typeof TicketGetOutputZodObject>): TicketV1 => {
  const { id, subject, category, priority, status, author, createdAt, messages } = ticket
  return {
    ticketId: id,
    subject,
    category: TICKET_CATEGORY_V1_BY_CATEGORY[category],
    priority: TICKET_PRIORITY_V1_BY_PRIORITY[priority],
    status: TICKET_STATUS_V1_BY_STATUS[status],
    createdBy: getTicketAuthorV1(author),
    createdAt,
    messages: messages.map((message) => {
      return getTicketMessageV1(message)
    }),
  }
}

export const TicketPageV1ZodObject = z.object({
  data: z.array(TicketV1ZodObject),
  pagination: PaginationV1ZodObject,
})
export type TicketPageV1 = z.infer<typeof TicketPageV1ZodObject>

export const TicketSearchQueryV1ZodObject = PaginationInputV1ZodObject.extend({
  status: TicketStatusV1Zod.optional(),
})
export type TicketSearchQueryV1 = z.infer<typeof TicketSearchQueryV1ZodObject>

export const TicketCreateV1ZodObject = z.object({
  subject: TicketV1ZodObject.shape.subject,
  category: TicketV1ZodObject.shape.category,
  priority: TicketV1ZodObject.shape.priority.optional(),
  message: TicketMessageV1ZodObject.shape.body,
})
export type TicketCreateV1 = z.infer<typeof TicketCreateV1ZodObject>

export const getTicketCreateFromV1 = (ticket: TicketCreateV1): TicketCreate => {
  const { subject, category, priority, message } = ticket
  return {
    subject,
    category: TICKET_CATEGORY_BY_CATEGORY_V1[category],
    priority: priority == null ? TICKET_PRIORITY_DEFAULT : TICKET_PRIORITY_BY_PRIORITY_V1[priority],
    message,
  }
}

export const TicketUpdateV1ZodObject = z.object({ status: TicketV1ZodObject.shape.status })
export type TicketUpdateV1 = z.infer<typeof TicketUpdateV1ZodObject>

export const TicketMessageCreateV1ZodObject = z.object({
  body: TicketMessageV1ZodObject.shape.body,
})
export type TicketMessageCreateV1 = z.infer<typeof TicketMessageCreateV1ZodObject>

export const TICKET_LAST_MESSAGE_PREVIEW_MAX_LENGTH = 200

/**
 * What the other services know of a ticket without asking for it.
 */
export interface TicketEventData {
  ticketId: Ticket["id"]
  status: TicketStatusV1
  lastMessagePreview: string
}

export interface GetTicketEventDataInput extends Pick<Ticket, "id" | "status"> {
  lastMessage: Pick<TicketMessage, "body">
}

export const getTicketEventData = (input: GetTicketEventDataInput): TicketEventData => {
  const { id, status, lastMessage } = input
  return {
    ticketId: id,
    status: TICKET_STATUS_V1_BY_STATUS[status],
    lastMessagePreview: truncate(lastMessage.body, TICKET_LAST_MESSAGE_PREVIEW_MAX_LENGTH),
  }
}
