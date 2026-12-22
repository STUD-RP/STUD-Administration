import type { Ticket, TicketAuthor, TicketGetOutput } from "../Ticket.ts"
import { ASSOCIATION_ADECAWEB_MOCK, ASSOCIATION_CNAMUS_MOCK } from "./Association.ts"
import {
  USER_SEARCH_ITEM_CAMILLE_MOCK,
  USER_SEARCH_ITEM_LUCAS_MOCK,
  USER_THEO_MOCK,
} from "./AuthUser.ts"

export const TICKET_AUTHOR_CAMILLE_MOCK = {
  id: USER_SEARCH_ITEM_CAMILLE_MOCK.id,
  user: {
    displayName: USER_SEARCH_ITEM_CAMILLE_MOCK.displayName,
    email: USER_SEARCH_ITEM_CAMILLE_MOCK.email,
    role: USER_SEARCH_ITEM_CAMILLE_MOCK.role,
  },
} as const satisfies TicketAuthor

export const TICKET_AUTHOR_LUCAS_MOCK = {
  id: USER_SEARCH_ITEM_LUCAS_MOCK.id,
  user: {
    displayName: USER_SEARCH_ITEM_LUCAS_MOCK.displayName,
    email: USER_SEARCH_ITEM_LUCAS_MOCK.email,
    role: USER_SEARCH_ITEM_LUCAS_MOCK.role,
  },
} as const satisfies TicketAuthor

export const TICKET_AUTHOR_THEO_MOCK = {
  id: USER_THEO_MOCK.id,
  user: {
    displayName: USER_THEO_MOCK.displayName,
    email: USER_THEO_MOCK.email,
    role: USER_THEO_MOCK.role,
  },
} as const satisfies TicketAuthor

/** A board member who opened a ticket through another service, and never signed in to the administration app. */
export const TICKET_AUTHOR_UNKNOWN_MOCK = {
  id: "01a1c53d-3b11-7c1e-9d4b-6f0e5b7a1c44",
  user: null,
} as const satisfies TicketAuthor

export const TICKET_PAYMENT_MOCK: TicketGetOutput = {
  id: "01a1c53d-3a11-7c1e-9d4b-6f0e5b7a1c01",
  association: { id: ASSOCIATION_CNAMUS_MOCK.id, name: ASSOCIATION_CNAMUS_MOCK.name },
  subject: "Le TPE refuse les paiements",
  category: "payment",
  priority: "high",
  status: "inProgress",
  author: TICKET_AUTHOR_UNKNOWN_MOCK,
  createdAt: new Date("2026-11-10T09:12:00.000Z"),
  lastMessageAt: new Date("2026-11-10T10:05:00.000Z"),
  messages: [
    {
      id: "01a1c53d-3c11-7c1e-9d4b-6f0e5b7a1c01",
      author: TICKET_AUTHOR_UNKNOWN_MOCK,
      body: "Depuis ce matin le TPE affiche une erreur.\n\nLe message est : paiement refusé, code 51.",
      sentAt: new Date("2026-11-10T09:12:00.000Z"),
    },
    {
      id: "01a1c53d-3c12-7c1e-9d4b-6f0e5b7a1c02",
      author: TICKET_AUTHOR_THEO_MOCK,
      body: "Nous regardons.",
      sentAt: new Date("2026-11-10T09:30:00.000Z"),
    },
    {
      id: "01a1c53d-3c13-7c1e-9d4b-6f0e5b7a1c03",
      author: TICKET_AUTHOR_CAMILLE_MOCK,
      body: "Merci, nous encaissons en espèces en attendant.",
      sentAt: new Date("2026-11-10T10:05:00.000Z"),
    },
  ],
}

export const TICKET_ACCESS_MOCK: Ticket = {
  id: "01a1c53d-3a12-7c1e-9d4b-6f0e5b7a1c02",
  association: { id: ASSOCIATION_ADECAWEB_MOCK.id, name: ASSOCIATION_ADECAWEB_MOCK.name },
  subject: "La nouvelle trésorière ne peut pas se connecter",
  category: "access",
  priority: "normal",
  status: "waitingCustomer",
  author: TICKET_AUTHOR_LUCAS_MOCK,
  createdAt: new Date("2026-11-12T14:20:00.000Z"),
  lastMessageAt: new Date("2026-11-13T08:00:00.000Z"),
}

export const TICKETS_MOCK: Ticket[] = [TICKET_ACCESS_MOCK, TICKET_PAYMENT_MOCK]
