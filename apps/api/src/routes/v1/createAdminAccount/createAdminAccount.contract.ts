import { oc } from "@orpc/contract"
import { AdminAccountCreateV1ZodObject, AdminAccountV1ZodObject } from "@repo/models/AuthUserV1"
import * as z from "zod"
import { AssociationParamsV1ZodObject } from "../AssociationParamsV1.ts"

export const createAdminAccountContract = oc
  .route({
    method: "POST",
    path: "/v1/associations/{association}/admin-accounts",
    description: "Invite a person to the board of an association, for the team of STUD'RP.",
    inputStructure: "detailed",
    successStatus: 201,
  })
  .input(z.object({ params: AssociationParamsV1ZodObject, body: AdminAccountCreateV1ZodObject }))
  .output(AdminAccountV1ZodObject)
