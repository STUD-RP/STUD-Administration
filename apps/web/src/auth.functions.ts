import { apiClient, getHasErrorCode } from "@repo/api-client"
import {
  AUTH_COOKIE_MAX_AGE_SECONDS,
  AUTH_COOKIE_NAME,
  AUTH_TOKEN_TYPE,
  AuthSignInStartOutputZodObject,
  CallbackZod,
} from "@repo/models/AuthUser"
import type { AuthState } from "@repo/models/AuthUser"
import { calculateSecondsFromDuration } from "@repo/utils/date"
import type { QueryClient } from "@tanstack/react-query"
import { queryOptions } from "@tanstack/react-query"
import { createServerFn, createServerOnlyFn } from "@tanstack/react-start"
import { deleteCookie, getCookie, setCookie } from "@tanstack/react-start/server"
import type * as z from "zod"

const AUTH_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: true,
  maxAge: AUTH_COOKIE_MAX_AGE_SECONDS,
  sameSite: "lax",
  path: "/",
} as const

export const setAuthCookie = createServerOnlyFn((authToken: string): void => {
  setCookie(AUTH_COOKIE_NAME, authToken, AUTH_COOKIE_OPTIONS)
})

export const deleteAuthCookie = createServerOnlyFn((): void => {
  deleteCookie(AUTH_COOKIE_NAME, AUTH_COOKIE_OPTIONS)
})

/**
 * What the return from Keycloak is checked against, so nobody signs a person in with the code of someone else.
 */
const AuthSignInCookieZodObject = AuthSignInStartOutputZodObject.omit({
  authorizationURL: true,
}).extend({ callback: CallbackZod })
type AuthSignInCookie = z.infer<typeof AuthSignInCookieZodObject>

const AUTH_SIGN_IN_COOKIE_NAME = "authSignIn"
const AUTH_SIGN_IN_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: true,
  maxAge: calculateSecondsFromDuration({ duration: { amount: 1, unit: "hour" } }),
  sameSite: "lax",
  path: "/server/auth",
} as const

export const setAuthSignInCookie = createServerOnlyFn((signIn: AuthSignInCookie): void => {
  setCookie(AUTH_SIGN_IN_COOKIE_NAME, JSON.stringify(signIn), AUTH_SIGN_IN_COOKIE_OPTIONS)
})

export const getAuthSignInCookie = createServerOnlyFn((): AuthSignInCookie | null => {
  try {
    return AuthSignInCookieZodObject.parse(JSON.parse(getCookie(AUTH_SIGN_IN_COOKIE_NAME) ?? ""))
  } catch {
    return null
  }
})

export const deleteAuthSignInCookie = createServerOnlyFn((): void => {
  deleteCookie(AUTH_SIGN_IN_COOKIE_NAME, AUTH_SIGN_IN_COOKIE_OPTIONS)
})

export const getAuthServer = createServerFn({
  method: "GET",
}).handler(async () => {
  const authToken = getCookie(AUTH_COOKIE_NAME)
  if (authToken == null || authToken.length <= 0) {
    return null
  }
  try {
    return await apiClient.auth.get({
      headers: {
        authorization: `${AUTH_TOKEN_TYPE} ${authToken}`,
      },
    })
  } catch (error) {
    if (getHasErrorCode(error, "UNAUTHORIZED")) {
      deleteAuthCookie()
      return null
    }
    throw error
  }
})

export const getAuthQueryOptions = queryOptions({
  queryKey: ["authServer"],
  queryFn: async () => {
    return await getAuthServer()
  },
  gcTime: Number.POSITIVE_INFINITY,
})

export const setAuthUser = (
  queryClient: QueryClient,
  patch: Partial<AuthState["user"]> | null,
): void => {
  queryClient.setQueryData(getAuthQueryOptions.queryKey, (oldData) => {
    if (patch == null || oldData == null) {
      return null
    }
    return {
      ...oldData,
      user: {
        ...oldData.user,
        ...patch,
      },
    }
  })
}

export const signOutAuthServer = createServerFn({
  method: "POST",
}).handler(async () => {
  const auth = await getAuthServer()
  if (auth != null) {
    await apiClient.auth.signOut.bySessionId({
      headers: {
        authorization: auth.authorization,
      },
      params: {
        sessionId: auth.sessionId,
      },
    })
  }
  deleteAuthCookie()
})
