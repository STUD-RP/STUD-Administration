import { oc } from "@orpc/contract"
import { AssociationBankSettingsMaskedV1ZodObject } from "@repo/models/AssociationV1"
import * as z from "zod"
import { AssociationParamsV1ZodObject } from "../AssociationParamsV1.ts"

export const getBankSettingsContract = oc
  .route({
    method: "GET",
    path: "/v1/associations/{association}/bank-settings",
    description: "Get the masked bank settings of an association, for the team of STUD'RP.",
    inputStructure: "detailed",
  })
  .input(z.object({ params: AssociationParamsV1ZodObject }))
  .output(AssociationBankSettingsMaskedV1ZodObject)
