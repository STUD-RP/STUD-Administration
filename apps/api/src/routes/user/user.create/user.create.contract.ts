import { oc } from "@orpc/contract"
import {
  AuthHeadersZodObject,
  UserCreateOutputZodObject,
  UserCreateZodObject,
} from "@repo/models/AuthUser"
import * as z from "zod"

export const userCreateContract = oc
  .route({
    method: "POST",
    path: "/user",
    tags: ["User"],
    description: "Create a user, for a super administrator.",
    inputStructure: "detailed",
  })
  .input(
    z.object({
      body: UserCreateZodObject,
      headers: AuthHeadersZodObject,
    }),
  )
  .output(UserCreateOutputZodObject)
