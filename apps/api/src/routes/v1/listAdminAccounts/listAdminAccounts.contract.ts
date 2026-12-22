import { oc } from "@orpc/contract"
import { AdminAccountV1ZodObject } from "@repo/models/AuthUserV1"
import * as z from "zod"
import { AssociationParamsV1ZodObject } from "../AssociationParamsV1.ts"

export const listAdminAccountsContract = oc
  .route({
    method: "GET",
    path: "/v1/associations/{association}/admin-accounts",
    description: "List the board members of an association, for the board and the team of STUD'RP.",
    inputStructure: "detailed",
  })
  .input(z.object({ params: AssociationParamsV1ZodObject }))
  .output(z.array(AdminAccountV1ZodObject))
