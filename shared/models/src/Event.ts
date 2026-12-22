import type { Association } from "./Association.ts"
import type { AssociationSettingsV1, AssociationStatusV1 } from "./AssociationV1.ts"
import { CentsV1Zod, getAssociationSettingsV1, STATUS_V1_BY_STATUS } from "./AssociationV1.ts"
import { AssociationZod } from "./Association.ts"
import type { Entity } from "./Entity.ts"
import { BooleanZod, EntityZod } from "./Entity.ts"
import * as z from "zod"

/**
 * What the other services know of an association without asking for it.
 */
export interface AssociationEventData extends Omit<AssociationSettingsV1, "hostingFeeCents"> {
  slug: Association["slug"]
  displayName: Association["name"]
  status: AssociationStatusV1
}

export const getAssociationEventData = (association: Association): AssociationEventData => {
  const { slug, name, status } = association
  const { hostingFeeCents: _hostingFeeCents, ...settings } = getAssociationSettingsV1(association)
  return { slug, displayName: name, status: STATUS_V1_BY_STATUS[status], ...settings }
}

/**
 * A business fact this service publishes once, and that the gateway delivers to the other services.
 *
 * @see https://github.com/STUD-RP/api-gateway/blob/main/contracts/common/events.yaml
 */
export interface EventPublished {
  /** The same at each attempt, so publishing the event again never duplicates it. */
  id: Entity["id"]
  type: "association.created" | "association.updated"

  /** The version of the shape of `data`. */
  version: 1
  source: "admin"
  association: Association["slug"]

  /** An ISO 8601 date, as the event is saved and sent as JSON. */
  occurredAt: string

  /** The request that caused the event. */
  correlationId?: Entity["id"]
  data: AssociationEventData
}

/**
 * What this service reads of a payment. The rest, such as the student who paid, is dropped before the event is saved.
 */
export const PaymentEventDataZodObject = z.object({
  paymentId: EntityZod.id,
  amountCents: CentsV1Zod,
  split: z.object({ platformAmountCents: CentsV1Zod }),
})
export type PaymentEventData = z.infer<typeof PaymentEventDataZodObject>

const EventReceivedEnvelopeZod = {
  /** The same at each delivery, as the gateway may deliver an event several times. */
  id: EntityZod.id,

  /** The version of the shape of `data`. */
  version: z.int().min(1),
  association: AssociationZod.slug,

  /** An ISO 8601 date, as the event is saved as JSON. */
  occurredAt: z.iso.datetime({ offset: true }),
}

/**
 * A business fact another service published, for the types the gateway delivers to this one.
 *
 * @see https://github.com/STUD-RP/api-gateway/blob/main/subscriptions.yaml
 */
export const EventReceivedZodObject = z.discriminatedUnion("type", [
  z.object({
    ...EventReceivedEnvelopeZod,
    type: z.literal(["payment.succeeded", "payment.refunded"]),
    data: PaymentEventDataZodObject,
  }),
  z.object({
    ...EventReceivedEnvelopeZod,
    type: z.literal([
      "student.anonymized",
      "sale.recorded",
      "sale.cancelled",
      "accounting.entry.created",
    ]),
    data: z.record(z.string(), z.unknown()),
  }),
])
export type EventReceived = z.infer<typeof EventReceivedZodObject>

export type EventReceivedType = EventReceived["type"]
type EventReceivedByType = { [Event in EventReceived as Event["type"]]: Event }
export type EventReceivedOfType<Type extends EventReceivedType> = EventReceivedByType[Type]

export const EventReceivedOutputZodObject = z.object({
  received: z.literal(true),
  duplicate: BooleanZod,
})
export type EventReceivedOutput = z.infer<typeof EventReceivedOutputZodObject>
