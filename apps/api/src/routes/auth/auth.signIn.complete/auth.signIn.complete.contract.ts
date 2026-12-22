import { oc } from "@orpc/contract"
import {
  AuthSignInCompleteOutputZodObject,
  AuthSignInCompleteZodObject,
} from "@repo/models/AuthUser"
import * as z from "zod"

export const authSignInCompleteContract = oc
  .route({
    method: "POST",
    path: "/auth/sign-in/complete",
    tags: ["Auth/SignIn"],
    description: "Sign in a person who manages associations.",
    inputStructure: "detailed",
  })
  .input(
    z.object({
      body: AuthSignInCompleteZodObject,
    }),
  )
  .output(AuthSignInCompleteOutputZodObject)
