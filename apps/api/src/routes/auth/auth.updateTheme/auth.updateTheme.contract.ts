import { oc } from "@orpc/contract"
import { AuthHeadersZodObject, ThemeZod } from "@repo/models/AuthUser"
import * as z from "zod"

export const authUpdateThemeContract = oc
  .route({
    method: "PUT",
    path: "/auth/user/theme",
    tags: ["Auth/User"],
    description: "Update the color theme of the authenticated user.",
    inputStructure: "detailed",
  })
  .input(
    z.object({
      body: z.object({
        theme: ThemeZod,
      }),
      headers: AuthHeadersZodObject,
    }),
  )
