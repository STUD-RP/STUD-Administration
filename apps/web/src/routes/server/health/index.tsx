import { getHealthResponse } from "@repo/models/Health"
import { createFileRoute } from "@tanstack/react-router"

export const Route = createFileRoute("/server/health/")({
  server: {
    handlers: {
      GET: () => {
        return getHealthResponse("UP")
      },
    },
  },
})
