import type { AssociationV1 } from "@repo/models/AssociationV1"
import type { EventReceived } from "@repo/models/Event"
import type { TicketCreateV1, TicketV1 } from "@repo/models/TicketV1"
import crypto from "node:crypto"
import { ADMIN_WEBHOOK_SECRET, GATEWAY_SECRET } from "../../../configuration.ts"
import { runQueuedJobsTest } from "../../../_test/utils.ts"
import type { Caller } from "../getCaller.ts"
import { handleV1Request } from "../handleV1Request.ts"

const V1_ORIGIN = "http://admin-api:4500"

export const CALLER_STUDRP_ADMIN: Caller = {
  id: "01a1c53d-2a11-7c1e-9d4b-6f0e5b7a1caa",
  roles: ["STUDRP_ADMIN"],
  association: null,
}

export const getServiceCaller = (name: string): Caller => {
  return { id: name, roles: ["SERVICE"], association: null }
}

export const getAssociationCaller = (
  association: AssociationV1["slug"],
  ...roles: string[]
): Caller => {
  return { id: "01a1c53d-2a11-7c1e-9d4b-6f0e5b7a1cbb", roles, association }
}

export const getGatewayHeaders = (caller: Caller): Record<string, string> => {
  const { id, roles, association } = caller
  return {
    "x-gateway-secret": GATEWAY_SECRET,
    "x-user-id": id,
    "x-user-roles": roles.join(","),
    ...(association == null ? {} : { "x-association": association }),
  }
}

export interface SendV1RequestTestInput {
  method: string
  path: string
  headers: Record<string, string>
  body?: BodyInit
}

export const sendV1RequestTest = async (input: SendV1RequestTestInput): Promise<Response> => {
  const { path, ...requestInitialization } = input
  return await handleV1Request({
    request: new Request(`${V1_ORIGIN}${path}`, requestInitialization),
    now: new Date(),
  })
}

export interface RequestV1TestInput {
  method: string
  path: string
  caller: Caller
  body?: unknown
}
export interface RequestV1TestOutput {
  status: number
  body: unknown
}

export const requestV1Test = async (input: RequestV1TestInput): Promise<RequestV1TestOutput> => {
  const { method, path, caller, body } = input
  const response = await sendV1RequestTest({
    method,
    path,
    headers: { ...getGatewayHeaders(caller), "content-type": "application/json" },
    body: body == null ? undefined : JSON.stringify(body),
  })
  return { status: response.status, body: await response.json() }
}

export const TICKET_CREATE_V1_TEST = {
  subject: "Le TPE refuse les paiements",
  category: "PAYMENT",
  priority: "HIGH",
  message: "Depuis ce matin le TPE affiche une erreur.",
} as const satisfies TicketCreateV1

export interface CreateTicketV1TestInput {
  association: AssociationV1["slug"]
  caller?: Caller
  ticket?: Partial<TicketCreateV1>
}
export const createTicketV1Test = async (input: CreateTicketV1TestInput): Promise<TicketV1> => {
  const { association, caller = getAssociationCaller(association, "BUREAU"), ticket } = input
  const { body } = await requestV1Test({
    method: "POST",
    path: `/v1/associations/${association}/tickets`,
    caller,
    body: { ...TICKET_CREATE_V1_TEST, ...ticket },
  })
  return body as TicketV1
}

/** As the gateway delivers it. */
export const EVENT_SALE_RECORDED = {
  id: "0b6c2f0e-6a4b-4a43-9d3c-2a6f8f0c1d11",
  type: "sale.recorded",
  version: 1,
  association: "cnamus",
  occurredAt: "2026-11-10T10:42:00Z",
  data: {
    saleId: "9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d",
    studentId: "3f1c2a8e-7b6d-4e15-9c4a-1d2e3f4a5b6c",
    totalCents: 50,
  },
} as const

export const getEventSignature = (body: string): string => {
  const signature = crypto.createHmac("sha256", ADMIN_WEBHOOK_SECRET).update(body).digest("hex")
  return `sha256=${signature}`
}

export const deliverEventTest = async (event: unknown): Promise<RequestV1TestOutput> => {
  const body = JSON.stringify(event)
  const response = await sendV1RequestTest({
    method: "POST",
    path: "/v1/webhooks/events",
    headers: { "content-type": "application/json", "x-studrp-signature": getEventSignature(body) },
    body,
  })
  return { status: response.status, body: await response.json() }
}

/**
 * Receives each event once the previous one is handled, so they change things in this order.
 */
export const receiveEventsTest = async (events: readonly EventReceived[]): Promise<void> => {
  for (const event of events) {
    await deliverEventTest(event)
    await runQueuedJobsTest()
  }
}
