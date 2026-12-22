import { ORPCError } from "@orpc/server"
import type { AssociationUpdateV1 } from "@repo/models/AssociationV1"
import { getAssociationChangesFromV1, getAssociationV1 } from "@repo/models/AssociationV1"
import { updateAssociation } from "../../../domain/Association/updateAssociation.ts"
import { database } from "../../../tools/database/database.ts"
import { getAssociationBySlug } from "../getAssociationBySlug.ts"
import { getHasAccess } from "../getHasAccess.ts"
import { getModifiedBy } from "../getModifiedBy.ts"
import { requireAccess, v1Procedure } from "../procedures.ts"

const getIsSubscriptionChanged = (association: AssociationUpdateV1): boolean => {
  const { status, settings } = association
  return status != null || settings?.commissionRate != null || settings?.hostingFeeCents != null
}

export const updateAssociationRouter = v1Procedure
  .use(requireAccess("BUREAU", "STUDRP_ADMIN"))
  .updateAssociation.handler(async ({ input, context }) => {
    const slug = input.params.association
    const isStudrpAdmin = getHasAccess({
      caller: context.caller,
      access: "STUDRP_ADMIN",
      association: slug,
    })
    if (getIsSubscriptionChanged(input.body) && !isStudrpAdmin) {
      throw new ORPCError("FORBIDDEN", {
        message: 'Only "STUDRP_ADMIN" updates "status", "commissionRate" and "hostingFeeCents".',
      })
    }

    const [{ id }, modifiedBy] = await Promise.all([
      getAssociationBySlug(slug),
      getModifiedBy(context.caller),
    ])
    await database.transaction().execute(async (transaction) => {
      await updateAssociation({
        transaction,
        associationId: id,
        managedAssociationsCondition: null,
        changes: getAssociationChangesFromV1(input.body),
        modifiedBy,
        requestId: context.requestId,
        now: context.now,
      })
    })
    return getAssociationV1(await getAssociationBySlug(slug))
  })
