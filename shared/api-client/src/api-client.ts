import type { ORPCErrorCode } from "@orpc/client"
import { createORPCClient, ORPCError } from "@orpc/client"
import type { ContractRouterClient } from "@orpc/contract"
import { ResponseValidationPlugin } from "@orpc/contract/plugins"
import { OpenAPILink } from "@orpc/openapi-client/fetch"
import { apiContract } from "@repo/api"
import { API_INTERNAL_URL, API_URL } from "@repo/utils/configuration"

export interface ApiClientContext {
  /** Sent on top of the ones the contract describes. */
  headers?: Headers
}

export const apiClient: ContractRouterClient<typeof apiContract, ApiClientContext> =
  createORPCClient(
    new OpenAPILink<ApiClientContext>(apiContract, {
      url: import.meta.env.SSR ? API_INTERNAL_URL : API_URL,
      headers: ({ context }) => {
        return context.headers ?? {}
      },
      plugins: [new ResponseValidationPlugin(apiContract)],
    }),
  )

export const getIsORPCError = (error: unknown): error is ORPCError<ORPCErrorCode, any> => {
  return error instanceof ORPCError
}

export const getErrorCode = (error: unknown): ORPCErrorCode | null => {
  if (!getIsORPCError(error)) {
    return null
  }
  return error.code
}

export const getHasErrorCode = (error: unknown, code: ORPCErrorCode): boolean => {
  return getErrorCode(error) === code
}
