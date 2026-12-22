import type { Association } from "./Association.ts"
import type { AssociationSettingsV1, AssociationStatusV1 } from "./AssociationV1.ts"
import { getAssociationSettingsV1, STATUS_V1_BY_STATUS } from "./AssociationV1.ts"
import type { Entity } from "./Entity.ts"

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
