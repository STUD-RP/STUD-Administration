import { ORPCError } from "@orpc/server"
import type { AssociationV1 } from "@repo/models/AssociationV1"
import { getIsSecretEqual } from "@repo/utils/crypto"
import { GATEWAY_SECRET } from "../../configuration.ts"

/**
 * Who calls the API, in the words of the gateway, which has already verified their token.
 *
 * @see https://github.com/STUD-RP/api-gateway/blob/main/contracts/gateway.openapi.yaml
 */
export interface Caller {
  /** The identifier of a user in Keycloak, or the name of a service, such as `money`. */
  id: string

  /** Never empty for a member of the association. The list is open, so a role may be unknown. */
  roles: string[]

  /** The association the roles apply to, `null` when the URL names none. */
  association: AssociationV1["slug"] | null
}

/**
 * Throws when the request does not come from the gateway, as anybody can write the other headers.
 */
export const getCaller = (headers: Headers): Caller => {
  const gatewaySecret = headers.get("x-gateway-secret") ?? ""
  if (!getIsSecretEqual(gatewaySecret, GATEWAY_SECRET)) {
    throw new ORPCError("UNAUTHORIZED", { message: 'Invalid "X-Gateway-Secret".' })
  }
  const id = headers.get("x-user-id") ?? ""
  if (id.length === 0) {
    throw new ORPCError("UNAUTHORIZED", { message: 'Missing "X-User-Id".' })
  }
  const roles = (headers.get("x-user-roles") ?? "")
    .split(",")
    .map((role) => {
      return role.trim()
    })
    .filter((role) => {
      return role.length > 0
    })
  return { id, roles, association: headers.get("x-association") }
}
