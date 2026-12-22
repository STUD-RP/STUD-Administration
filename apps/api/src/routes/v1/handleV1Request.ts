import { OpenAPIHandler } from "@orpc/openapi/fetch"
import { ORPCError } from "@orpc/server"
import { EntityZod } from "@repo/models/Entity"
import crypto from "node:crypto"
import { assertEventSignature } from "./assertEventSignature.ts"
import type { Caller } from "./getCaller.ts"
import { getCaller } from "./getCaller.ts"
import type { Problem } from "./getProblem.ts"
import { getProblemDescription } from "./getProblem.ts"
import type { V1Context } from "./procedures.ts"
import { EVENTS_PATH } from "./receiveAdminEvent/receiveAdminEvent.contract.ts"
import { v1Router } from "./router.ts"

const REQUEST_ID_HEADER_NAME = "x-request-id"

interface V1RequestContext extends V1Context {
  request: Request
}

const authenticate = async (request: Request): Promise<Caller | null> => {
  if (new URL(request.url).pathname === EVENTS_PATH) {
    await assertEventSignature(request)
    return null
  }
  return getCaller(request.headers)
}

const v1Handler = new OpenAPIHandler<V1RequestContext>(v1Router, {
  interceptors: [
    async (options) => {
      const { request, requestId } = options.context
      try {
        const result = await options.next({
          ...options,
          context: { ...options.context, caller: await authenticate(request) },
        })
        if (!result.matched) {
          throw new ORPCError("NOT_FOUND", { message: "This route does not exist." })
        }
        return result
      } catch (error) {
        const problem: Problem = {
          ...getProblemDescription(error),
          instance: new URL(request.url).pathname,
          requestId,
        }
        if (problem.status >= 500) {
          console.error(`Request "${requestId}" failed:`, error)
        }
        return { matched: true, response: { status: problem.status, headers: {}, body: problem } }
      }
    },
  ],
})

export interface HandleV1RequestInput {
  request: Request
  now: Date
}

/**
 * Answers the other services, whose requests all come through their gateway.
 */
export const handleV1Request = async (input: HandleV1RequestInput): Promise<Response> => {
  const { request, now } = input
  const requestId =
    EntityZod.id.safeParse(request.headers.get(REQUEST_ID_HEADER_NAME)).data ??
    crypto.randomUUIDv7()

  const { response } = await v1Handler.handle(request, {
    context: { request, requestId, now, caller: null },
  })
  if (response == null) {
    throw new Error(`Request "${requestId}" has no response.`)
  }
  response.headers.set(REQUEST_ID_HEADER_NAME, requestId)
  if (!response.ok) {
    response.headers.set("content-type", "application/problem+json")
  }
  return response
}
