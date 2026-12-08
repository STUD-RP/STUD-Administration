import { oc } from "@orpc/contract"
import { AuthHeadersZodObject, UserUpdateRoleZodObject } from "@repo/models/AuthUser"
import * as z from "zod"

export const userUpdateRoleContract = oc
  .route({
    method: "PUT",
    path: "/user/role",
    tags: ["User"],
    description: "Update the role of users, for a super administrator.",
    inputStructure: "detailed",
  })
  .input(
    z.object({
      body: UserUpdateRoleZodObject,
      headers: AuthHeadersZodObject,
    }),
  )
