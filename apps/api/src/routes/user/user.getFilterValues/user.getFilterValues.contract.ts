import { oc } from "@orpc/contract"
import {
  AuthHeadersZodObject,
  UserFilterValuesQueryZodObject,
  UserFilterValuesZodObject,
} from "@repo/models/AuthUser"
import * as z from "zod"

export const userGetFilterValuesContract = oc
  .route({
    method: "GET",
    path: "/user/filter-values",
    tags: ["User"],
    description: "Search the associations the authenticated user can filter the users by.",
    inputStructure: "detailed",
  })
  .input(
    z.object({
      headers: AuthHeadersZodObject,
      query: UserFilterValuesQueryZodObject,
    }),
  )
  .output(UserFilterValuesZodObject)
