import { createORPCErrorFromJson, isORPCErrorJson, toORPCError } from "@orpc/client"
import { getIsORPCError } from "@repo/api-client"
import { API_PATH_PREFIX, WEB_URL } from "@repo/utils/configuration"
import { calculateSecondsFromDuration } from "@repo/utils/date"
import { createSerializationAdapter } from "@tanstack/react-router"
import { createCsrfMiddleware, createMiddleware, createStart } from "@tanstack/react-start"
import { setResponseHeader } from "@tanstack/react-start/server"
import { randomBytes } from "node:crypto"

const csrfMiddleware = createCsrfMiddleware({
  filter: (context) => {
    return context.handlerType === "serverFn"
  },
  origin: new URL(WEB_URL).origin,
})

const NONCE_RANDOM_BYTES = 16
const STRICT_TRANSPORT_SECURITY = `max-age=${calculateSecondsFromDuration({
  duration: { amount: 2, unit: "year" },
})}; includeSubDomains`
const CONTENT_SECURITY_POLICY_WITHOUT_SCRIPTS = [
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ")

const securityHeadersMiddleware = createMiddleware({ type: "request" }).server(
  async ({ next, pathname }) => {
    setResponseHeader("Strict-Transport-Security", STRICT_TRANSPORT_SECURITY)
    const isApiResponse = pathname === API_PATH_PREFIX || pathname.startsWith(`${API_PATH_PREFIX}/`)
    if (isApiResponse) {
      return await next()
    }
    const nonce = randomBytes(NONCE_RANDOM_BYTES).toString("base64")
    setResponseHeader(
      "Content-Security-Policy",
      `${CONTENT_SECURITY_POLICY_WITHOUT_SCRIPTS}; script-src 'nonce-${nonce}' 'strict-dynamic' 'unsafe-eval'`,
    )
    return await next({ context: { nonce } })
  },
)

const apiErrorSerializationAdapter = createSerializationAdapter({
  key: "ORPCError",
  test: getIsORPCError,
  toSerializable: (error) => {
    return JSON.stringify(error.toJSON())
  },
  fromSerializable: (serializedError) => {
    const errorJSON: unknown = JSON.parse(serializedError)
    if (!isORPCErrorJson(errorJSON)) {
      return toORPCError(errorJSON)
    }
    return createORPCErrorFromJson(errorJSON)
  },
})

export const startInstance = createStart(() => {
  return {
    requestMiddleware: [securityHeadersMiddleware, csrfMiddleware],
    serializationAdapters: [apiErrorSerializationAdapter],
  }
})
