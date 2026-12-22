import { getDefaultCatchZod } from "@repo/models/Entity"
import * as z from "zod"

export const TICKET_TABS = ["general", "history"] as const
export type TicketTab = (typeof TICKET_TABS)[number]

export const TICKET_TAB_DEFAULT = "general" satisfies TicketTab

export const TicketTabZod = getDefaultCatchZod(z.enum(TICKET_TABS), TICKET_TAB_DEFAULT)
