import { oc } from "@orpc/contract"
import { AuthSignInStartOutputZodObject } from "@repo/models/AuthUser"

export const authSignInStartContract = oc
  .route({
    method: "POST",
    path: "/auth/sign-in/start",
    tags: ["Auth/SignIn"],
    description: "Prepare the sign-in of a person.",
  })
  .output(AuthSignInStartOutputZodObject)
