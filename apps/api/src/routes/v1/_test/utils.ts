import type { AssociationV1 } from "@repo/models/AssociationV1"
import { GATEWAY_SECRET } from "../../../configuration.ts"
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
