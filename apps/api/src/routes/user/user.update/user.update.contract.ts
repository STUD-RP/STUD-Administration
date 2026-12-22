import { oc } from "@orpc/contract"
import { AuthHeadersZodObject, UserUpdateZodObject, UserZod } from "@repo/models/AuthUser"
import * as z from "zod"

export const userUpdateContract = oc
  .route({
    method: "PUT",
    path: "/user/{id}",
    tags: ["User"],
    description: "Update a user, for a super administrator.",
    inputStructure: "detailed",
  })
  .input(
    z.object({
      params: z.object({
        id: UserZod.id,
      }),
      body: UserUpdateZodObject,
      headers: AuthHeadersZodObject,
    }),
  )
