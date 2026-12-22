import { oc } from "@orpc/contract"
import { AssociationPaymentSettingsV1ZodObject } from "@repo/models/AssociationV1"
import * as z from "zod"
import { AssociationParamsV1ZodObject } from "../AssociationParamsV1.ts"

export const getBankSettingsForMoneyContract = oc
  .route({
    method: "GET",
    path: "/v1/internal/associations/{association}/bank-settings",
    description: "Get the bank settings of an association in clear, for the STUD'RP MONEY service.",
    inputStructure: "detailed",
  })
  .input(z.object({ params: AssociationParamsV1ZodObject }))
  .output(AssociationPaymentSettingsV1ZodObject)
