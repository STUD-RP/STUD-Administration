import { oc } from "@orpc/contract"
import { AuthHeadersZodObject } from "@repo/models/AuthUser"
import {
  LogDataFilterValuesInputZodObject,
  LogDataFilterValuesZodObject,
} from "@repo/models/LogData"
import * as z from "zod"

export const logDataGetFilterValuesContract = oc
  .route({
    method: "GET",
    path: "/log-data/filter-values",
    tags: ["LogData"],
    description:
      "Get the values the history of an entity, or of every entity, the authenticated user manages can be filtered by.",
    inputStructure: "detailed",
  })
  .input(
    z.object({
      headers: AuthHeadersZodObject,
      query: LogDataFilterValuesInputZodObject,
    }),
  )
  .output(LogDataFilterValuesZodObject)
