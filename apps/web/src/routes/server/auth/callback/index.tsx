import { apiClient, getHasErrorCode } from "@repo/api-client"
import { ROUTE_AUTH_WEB_SIGN_IN, ROUTE_AUTH_WEB_USER } from "@repo/models/AuthUser"
import { createFileRoute, redirect } from "@tanstack/react-router"
import {
  deleteAuthCookie,
  getAuthSignInCookie,
  setAuthCookie,
  deleteAuthSignInCookie,
} from "../../../../auth.functions.ts"
import { getSignInPreferences } from "../../../../i18n/i18n.functions.ts"

/**
 * What the browser tells about the device of the user, which their last connection shows.
 */
const DEVICE_HEADER_NAME_REGEX = /^(?:user-agent|sec-ch-ua.*)$/u

const getDeviceHeaders = (headers: Headers): Headers => {
  return new Headers(
    [...headers].filter(([name]) => {
      return DEVICE_HEADER_NAME_REGEX.test(name)
    }),
  )
}

export const Route = createFileRoute("/server/auth/callback/")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const { searchParams } = new URL(request.url)
        const code = searchParams.get("code")
        const signIn = getAuthSignInCookie()
        deleteAuthSignInCookie()

        const signInFailedRedirect = redirect({
          to: ROUTE_AUTH_WEB_SIGN_IN,
          search: { callback: signIn?.callback, hasFailed: true },
        })
        if (code == null || signIn == null || signIn.state !== searchParams.get("state")) {
          throw signInFailedRedirect
        }

        try {
          const { token } = await apiClient.auth.signIn.complete(
            {
              body: {
                code,
                nonce: signIn.nonce,
                codeVerifier: signIn.codeVerifier,
                ...getSignInPreferences(),
              },
            },
            { context: { headers: getDeviceHeaders(request.headers) } },
          )
          setAuthCookie(token)
        } catch (error) {
          if (getHasErrorCode(error, "FORBIDDEN")) {
            deleteAuthCookie()
            throw redirect({ to: "/auth/refused" })
          }
          if (!getHasErrorCode(error, "UNAUTHORIZED")) {
            console.error(error)
          }
          throw signInFailedRedirect
        }
        throw redirect({ to: signIn.callback ?? ROUTE_AUTH_WEB_USER })
      },
    },
  },
})
