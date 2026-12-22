import { API_INTERNAL_URL, API_PATH_PREFIX } from "@repo/utils/configuration"
import { createFileRoute } from "@tanstack/react-router"

export const Route = createFileRoute("/api/$")({
  server: {
    handlers: {
      ANY: async ({ request }) => {
        const url = new URL(request.url)
        const apiPath = url.pathname.slice(API_PATH_PREFIX.length)
        const apiRequest = new Request(`${API_INTERNAL_URL}${apiPath}${url.search}`, request)
        return await fetch(apiRequest, { redirect: "manual" })
      },
    },
  },
})
