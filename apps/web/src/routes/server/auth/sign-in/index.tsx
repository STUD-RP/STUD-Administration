import { apiClient } from "@repo/api-client"
import { CallbackZod } from "@repo/models/AuthUser"
import { getDefaultCatchZod } from "@repo/models/Entity"
import { createFileRoute, redirect } from "@tanstack/react-router"
import { setAuthSignInCookie } from "../../../../auth.functions.ts"

export const Route = createFileRoute("/server/auth/sign-in/")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const { authorizationURL, ...secrets } = await apiClient.auth.signIn.start()
        setAuthSignInCookie({
          ...secrets,
          callback: getDefaultCatchZod(CallbackZod, null).parse(
            new URL(request.url).searchParams.get("callback"),
          ),
        })
        throw redirect({ href: authorizationURL })
      },
    },
  },
})
