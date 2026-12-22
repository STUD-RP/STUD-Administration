import { oc } from "@orpc/contract"
import { AssociationBankSettingsZodObject, AssociationZod } from "@repo/models/Association"
import { AuthHeadersZodObject } from "@repo/models/AuthUser"
import * as z from "zod"

export const associationGetBankSettingsContract = oc
  .route({
    method: "GET",
    path: "/association/{id}/bank-settings",
    tags: ["Association"],
    description: "Get the bank settings of an association, for a super administrator.",
    inputStructure: "detailed",
  })
  .input(
    z.object({
      params: z.object({
        id: AssociationZod.id,
      }),
      headers: AuthHeadersZodObject,
    }),
  )
  .output(AssociationBankSettingsZodObject)
