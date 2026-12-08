import { oc } from "@orpc/contract"
import {
  AuthHeadersZodObject,
  UserSearchOutputZodObject,
  UserSearchQueryZodObject,
} from "@repo/models/AuthUser"
import * as z from "zod"

export const userSearchContract = oc
  .route({
    method: "GET",
    path: "/user/search",
    tags: ["User"],
    description: "Search the users the authenticated user manages.",
    inputStructure: "detailed",
  })
  .input(
    z.object({
      headers: AuthHeadersZodObject,
      query: UserSearchQueryZodObject,
    }),
  )
  .output(UserSearchOutputZodObject)
