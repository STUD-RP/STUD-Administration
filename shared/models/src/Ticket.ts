import * as z from "zod"
import { AssociationSummaryZodObject, AssociationZod } from "./Association.ts"
import { UserZod } from "./AuthUser.ts"
import {
  EntityZod,
  PAGINATION_PER_PAGE_DEFAULT,
  PaginationInformationZod,
  PaginationInputZod,
  SearchQueryZod,
  TextZod,
  getDefaultCatchZod,
  getFilterArrayZod,
  getGroupByZod,
  getSortZod,
} from "./Entity.ts"

export const TICKET_SUBJECT_MIN_LENGTH = 3
export const TICKET_SUBJECT_MAX_LENGTH = 200

export const TICKET_MESSAGE_BODY_MAX_LENGTH = 10_000

/** From the opening to the resolution, the order a list sorted by status follows. */
export const TICKET_STATUSES = ["open", "inProgress", "waitingCustomer", "resolved"] as const
export type TicketStatus = (typeof TICKET_STATUSES)[number]
export const TicketStatusZod = z.enum(TICKET_STATUSES)

export const TICKET_CATEGORIES = ["payment", "accounting", "access", "bug", "other"] as const
export type TicketCategory = (typeof TICKET_CATEGORIES)[number]
export const TicketCategoryZod = z.enum(TICKET_CATEGORIES)

/** From the least to the most urgent, the order a list sorted by priority follows. */
export const TICKET_PRIORITIES = ["low", "normal", "high"] as const
export type TicketPriority = (typeof TICKET_PRIORITIES)[number]
export const TicketPriorityZod = z.enum(TICKET_PRIORITIES)
export const TICKET_PRIORITY_DEFAULT = "normal" satisfies TicketPriority

/**
 * Who wrote a ticket or a message, from the administration app or through another service. Both know them by the same identifier.
 */
export const TicketAuthorZodObject = z.object({
  id: UserZod.id,

  /** `null` for a person who is not a user of the administration app. */
  user: z
    .object({
      displayName: UserZod.displayName,
      email: UserZod.email,
      role: UserZod.role,
    })
    .nullable(),
})
export type TicketAuthor = z.infer<typeof TicketAuthorZodObject>

export const TicketMessageZod = {
  id: EntityZod.id,
  author: TicketAuthorZodObject,
  body: TextZod.min(1).max(TICKET_MESSAGE_BODY_MAX_LENGTH),
  sentAt: z.coerce.date<Date | string>(),
}
export const TicketMessageZodObject = z.object(TicketMessageZod)
export type TicketMessage = z.infer<typeof TicketMessageZodObject>

export const TicketZod = {
  id: EntityZod.id,
  association: AssociationSummaryZodObject,
  subject: TextZod.min(TICKET_SUBJECT_MIN_LENGTH).max(TICKET_SUBJECT_MAX_LENGTH),
  category: TicketCategoryZod,
  priority: TicketPriorityZod,
  status: TicketStatusZod,
  author: TicketAuthorZodObject,
  createdAt: z.coerce.date<Date>(),
  lastMessageAt: z.coerce.date<Date>(),
}
export const TicketZodObject = z.object(TicketZod)
export type Ticket = z.infer<typeof TicketZodObject>

export const TicketGetOutputZodObject = TicketZodObject.extend({
  /** The oldest first, so the thread starts with the description of the problem. */
  messages: z.array(TicketMessageZodObject),
})
export type TicketGetOutput = z.infer<typeof TicketGetOutputZodObject>

export const TicketCreateZodObject = z.object({
  subject: TicketZod.subject,
  category: TicketZod.category,
  priority: TicketZod.priority,

  /** The first message of the ticket, which describes the problem. */
  message: TicketMessageZod.body,
})
export type TicketCreate = z.infer<typeof TicketCreateZodObject>

export const TicketCreateInputZodObject = TicketCreateZodObject.extend({
  associationId: AssociationZod.id,
})
export type TicketCreateInput = z.infer<typeof TicketCreateInputZodObject>

export const TicketCreateOutputZodObject = z.object({ id: TicketZod.id })
export type TicketCreateOutput = z.infer<typeof TicketCreateOutputZodObject>

export const TicketUpdateStatusZodObject = z.object({ status: TicketZod.status })
export type TicketUpdateStatus = z.infer<typeof TicketUpdateStatusZodObject>

export const TicketMessageCreateZodObject = z.object({ body: TicketMessageZod.body })
export type TicketMessageCreate = z.infer<typeof TicketMessageCreateZodObject>

export const TICKET_SORTABLE_FIELDS = [
  "subject",
  "association",
  "status",
  "category",
  "priority",
  "createdAt",
  "lastMessageAt",
] as const
export type TicketSortableField = (typeof TICKET_SORTABLE_FIELDS)[number]

export const TICKET_GROUPABLE_FIELDS = [
  "association",
  "status",
  "category",
  "priority",
] as const satisfies TicketSortableField[]
export type TicketGroupableField = (typeof TICKET_GROUPABLE_FIELDS)[number]

const { sortBy: TicketSortByZod, sortDirection: TicketSortDirectionZod } = getSortZod(
  TICKET_SORTABLE_FIELDS,
  "lastMessageAt",
  "desc",
)

export const TicketSearchFiltersZod = {
  status: getFilterArrayZod(TicketStatusZod),
  category: getFilterArrayZod(TicketCategoryZod),
  priority: getFilterArrayZod(TicketPriorityZod),
  associationIds: getFilterArrayZod(AssociationZod.id),
}
export const TicketSearchFiltersZodObject = z.object(TicketSearchFiltersZod)
export type TicketSearchFilters = z.infer<typeof TicketSearchFiltersZodObject>

export const TicketSearchQueryZod = {
  query: getDefaultCatchZod(SearchQueryZod, null),
  page: getDefaultCatchZod(PaginationInputZod.page, 1),
  perPage: getDefaultCatchZod(PaginationInputZod.perPage, PAGINATION_PER_PAGE_DEFAULT),
  sortBy: TicketSortByZod,
  sortDirection: TicketSortDirectionZod,
  groupBy: getGroupByZod(TICKET_GROUPABLE_FIELDS),
  ...TicketSearchFiltersZod,
}
export const TicketSearchQueryZodObject = z.object(TicketSearchQueryZod)
export type TicketSearchQuery = z.infer<typeof TicketSearchQueryZodObject>

export const TicketSearchOutputZodObject = z.object({
  items: z.array(TicketZodObject),
  totalItems: PaginationInformationZod.totalItems,
  perPage: PaginationInputZod.perPage,
})
export type TicketSearchOutput = z.infer<typeof TicketSearchOutputZodObject>

export const TicketFilterValuesQueryZodObject = z.object({
  query: getDefaultCatchZod(SearchQueryZod, null),
  values: getFilterArrayZod(AssociationZod.id),
  page: getDefaultCatchZod(PaginationInputZod.page, 1),
  perPage: getDefaultCatchZod(PaginationInputZod.perPage, PAGINATION_PER_PAGE_DEFAULT),
})
export type TicketFilterValuesQuery = z.infer<typeof TicketFilterValuesQueryZodObject>

export const TicketFilterValuesZodObject = z.object({
  items: z.array(AssociationSummaryZodObject),
  totalItems: PaginationInformationZod.totalItems,
  perPage: PaginationInputZod.perPage,
})
export type TicketFilterValues = z.infer<typeof TicketFilterValuesZodObject>
