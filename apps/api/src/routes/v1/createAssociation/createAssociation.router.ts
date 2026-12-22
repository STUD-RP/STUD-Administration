import { getAssociationCreateFromV1, getAssociationV1 } from "@repo/models/AssociationV1"
import { createAssociation } from "../../../domain/Association/createAssociation.ts"
import { database } from "../../../tools/database/database.ts"
import { getAssociationBySlug } from "../getAssociationBySlug.ts"
import { requireAccess, v1Procedure } from "../procedures.ts"

export const createAssociationRouter = v1Procedure
  .use(requireAccess("STUDRP_ADMIN"))
  .createAssociation.handler(async ({ input, context }) => {
    const { slug } = input.body

    await database.transaction().execute(async (transaction) => {
      await createAssociation({
        transaction,
        association: getAssociationCreateFromV1(input.body),
        modifiedBy: null,
        requestId: context.requestId,
        now: context.now,
      })
    })

    return {
      headers: { location: `associations/${slug}` },
      body: getAssociationV1(await getAssociationBySlug(slug)),
    }
  })
