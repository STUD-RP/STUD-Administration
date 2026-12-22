import { getAssociationV1 } from "@repo/models/AssociationV1"
import { getAssociationBySlug } from "../getAssociationBySlug.ts"
import { requireAccess, v1Procedure } from "../procedures.ts"

export const getAssociationRouter = v1Procedure
  .use(requireAccess("MEMBER", "SERVICE", "STUDRP_ADMIN"))
  .getAssociation.handler(async ({ input }) => {
    return getAssociationV1(await getAssociationBySlug(input.params.association))
  })
