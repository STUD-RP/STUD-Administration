import { oc } from "@orpc/contract"
import { AuthHeadersZodObject, UserGetOutputZodObject, UserZod } from "@repo/models/AuthUser"
import * as z from "zod"

export const userGetContract = oc
  .route({
    method: "GET",
    path: "/user/{id}",
    tags: ["User"],
    description: "Get a user the authenticated user manages.",
    inputStructure: "detailed",
  })
  .input(
    z.object({
      params: z.object({
        id: UserZod.id,
      }),
      headers: AuthHeadersZodObject,
    }),
  )
  .output(UserGetOutputZodObject)
