import { getAdminAccountV1 } from "@repo/models/AuthUserV1"
import { inviteUser } from "../../../domain/AuthUser/inviteUser.ts"
import { database } from "../../../tools/database/database.ts"
import { getAssociationBySlug } from "../getAssociationBySlug.ts"
import { getModifiedBy } from "../getModifiedBy.ts"
import { requireAccess, v1Procedure } from "../procedures.ts"

export const createAdminAccountRouter = v1Procedure
  .use(requireAccess("STUDRP_ADMIN"))
  .createAdminAccount.handler(async ({ input, context }) => {
    const { email, firstName, lastName } = input.body
    const [association, modifiedBy] = await Promise.all([
      getAssociationBySlug(input.params.association),
      getModifiedBy(context.caller),
    ])
    const account = await database.transaction().execute(async (transaction) => {
      return await inviteUser({
        transaction,
        user: { email, firstName, lastName, associationIds: [association.id] },
        invitationPending: "conflict",
        modifiedBy,
      })
    })
    return getAdminAccountV1(account)
  })
