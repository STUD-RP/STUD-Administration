import type { AssociationV1 } from "@repo/models/AssociationV1"
import { assertUnreachable } from "@repo/utils/function"
import type { Caller } from "./getCaller.ts"

export const SERVICE_MONEY = "money"

/**
 * - `STUDRP_ADMIN`: the team of STUD'RP, for every association.
 * - `BUREAU`: a board member of the association of the URL.
 * - `MEMBER`: whoever has a role in the association of the URL, even an unknown one.
 * - `SERVICE`: any service, for every association.
 * - `MONEY`: only the service of the STUD'RP MONEY team, for every association.
 */
export type Access = "STUDRP_ADMIN" | "BUREAU" | "MEMBER" | "SERVICE" | "MONEY"

export interface GetHasAccessInput {
  caller: Caller
  access: Access

  /** The association of the URL. */
  association: AssociationV1["slug"] | null
}

export const getHasAccess = (input: GetHasAccessInput): boolean => {
  const { caller, access, association } = input
  const isInAssociation = association != null && caller.association === association
  switch (access) {
    case "STUDRP_ADMIN":
    case "SERVICE": {
      return caller.roles.includes(access)
    }
    case "MONEY": {
      return caller.roles.includes("SERVICE") && caller.id === SERVICE_MONEY
    }
    case "BUREAU": {
      return isInAssociation && caller.roles.includes(access)
    }
    case "MEMBER": {
      return isInAssociation && caller.roles.length > 0
    }
    default: {
      return assertUnreachable(access)
    }
  }
}
