const beforeTimeMs = performance.now()

import "zod/compile"
import { OpenAPIHandler } from "@orpc/openapi/fetch"
import { OpenAPIReferencePlugin } from "@orpc/openapi/plugins"
import { onError, ORPCError } from "@orpc/server"
import { RequestHeadersPlugin, ResponseHeadersPlugin } from "@orpc/server/plugins"
import { ZodToJsonSchemaConverter } from "@orpc/zod/zod4"
import { getHealthResponse } from "@repo/models/Health"
import {
  API_URL,
  getIsV1Path,
  IS_PRODUCTION,
  MEGABYTE,
  NAME,
  VERSION,
} from "@repo/utils/configuration"
import {
  calculateMillisecondsFromDuration,
  calculateSecondsFromDuration,
  prettyMilliseconds,
} from "@repo/utils/date"
import Bun from "bun"
import util from "node:util"
import { HOST, PORT } from "./configuration.ts"
import { apiRouter } from "./routes/router.ts"
import { handleV1Request } from "./routes/v1/handleV1Request.ts"
import { cleanup, startDraining } from "./tools/cleanup.ts"
import { migrateDatabase } from "./tools/database/migrateDatabase.ts"
import { getHealthStatus, ROUTE_HEALTH } from "./tools/health.ts"
import { queueInit, queueStartWorker } from "./tools/queue.ts"

const openAPIHandler = new OpenAPIHandler(apiRouter, {
  interceptors: [
    onError((error) => {
      if (!(error instanceof ORPCError)) {
        console.error(error)
      }
    }),
  ],
  plugins: [
    new RequestHeadersPlugin(),
    new ResponseHeadersPlugin(),
    new OpenAPIReferencePlugin({
      docsProvider: "scalar",
      docsTitle: `${NAME} API`,
      docsHead: `<meta name="robots" content="noindex, nofollow" />`,
      schemaConverters: [new ZodToJsonSchemaConverter()],
      specGenerateOptions: {
        info: {
          title: NAME,
          version: VERSION,
        },
        servers: [{ url: API_URL }],
      },
    }),
  ],
})

await migrateDatabase()
await queueInit()
await queueStartWorker()

const server = Bun.serve({
  hostname: HOST,
  port: PORT,
  maxRequestBodySize: MEGABYTE,
  idleTimeout: calculateSecondsFromDuration({ duration: { amount: 2, unit: "minute" } }),
  routes: {
    [ROUTE_HEALTH]: {
      GET: async () => {
        return getHealthResponse(await getHealthStatus())
      },
    },
  },
  fetch: async (request) => {
    const now = new Date()
    if (getIsV1Path(new URL(request.url).pathname)) {
      return await handleV1Request({ request, now })
    }
    const { matched, response } = await openAPIHandler.handle(request, { context: { now } })
    if (matched) {
      return response
    }
    return new Response("Not Found", { status: 404 })
  },
  error: (error) => {
    console.error(error)
    return new Response("Internal server error.", { status: 500 })
  },
})

let isShuttingDown = false

const DRAIN_DELAY_MS = calculateMillisecondsFromDuration({
  duration: {
    amount: 3,
    unit: "second",
  },
})

const gracefulShutdown = async (): Promise<void> => {
  if (isShuttingDown) {
    return
  }
  isShuttingDown = true
  startDraining()
  if (IS_PRODUCTION) {
    await new Promise<void>((resolve) => {
      setTimeout(resolve, DRAIN_DELAY_MS)
    })
  }
  await server.stop(true)
  await cleanup()
  process.exit(0)
}
process.on("SIGTERM", gracefulShutdown)
process.on("SIGINT", gracefulShutdown)

const elapsedTimeMs = performance.now() - beforeTimeMs
console.log(
  `API ${util.styleText("bold", `v${VERSION}`)} listening at ${util.styleText("cyan", server.url.origin)}`,
)
console.log(`Ready in ${prettyMilliseconds(elapsedTimeMs)}`)
console.log()
