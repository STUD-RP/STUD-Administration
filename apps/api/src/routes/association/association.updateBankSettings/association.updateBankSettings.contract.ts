import { oc } from "@orpc/contract"
import { AssociationBankSettingsUpdateZodObject, AssociationZod } from "@repo/models/Association"
import { AuthHeadersZodObject } from "@repo/models/AuthUser"
import * as z from "zod"

export const associationUpdateBankSettingsContract = oc
  .route({
    method: "PUT",
    path: "/association/{id}/bank-settings",
    tags: ["Association"],
    description: "Update the bank settings of an association, for a super administrator.",
    inputStructure: "detailed",
  })
  .input(
    z.object({
      params: z.object({
        id: AssociationZod.id,
      }),
      body: AssociationBankSettingsUpdateZodObject,
      headers: AuthHeadersZodObject,
    }),
  )
