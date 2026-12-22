import { oc } from "@orpc/contract"
import { AuthHeadersZodObject } from "@repo/models/AuthUser"
import { LogDataSearchInputZodObject, LogDataSearchOutputZodObject } from "@repo/models/LogData"
import * as z from "zod"

export const logDataSearchContract = oc
  .route({
    method: "GET",
    path: "/log-data/search",
    tags: ["LogData"],
    description:
      "Search the history of an entity, or of every entity, the authenticated user manages.",
    inputStructure: "detailed",
  })
  .input(
    z.object({
      headers: AuthHeadersZodObject,
      query: LogDataSearchInputZodObject,
    }),
  )
  .output(LogDataSearchOutputZodObject)
