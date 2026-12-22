import { createAssociation } from "../../../domain/Association/createAssociation.ts"
import { authenticatedProcedure } from "../../../oRPC.ts"
import { database } from "../../../tools/database/database.ts"
import { assertSuperAdministrator } from "../../../domain/AuthUser/assertSuperAdministrator.ts"

export const associationCreateRouter = authenticatedProcedure.association.create.handler(
  async ({ input, context }) => {
    const authenticatedUserId = context.auth.userId

    return await database.transaction().execute(async (transaction) => {
      await assertSuperAdministrator({
        transaction,
        userId: authenticatedUserId,
        action: "creates associations",
      })
      return await createAssociation({
        transaction,
        association: input.body,
        modifiedBy: authenticatedUserId,
        requestId: null,
        now: context.now,
      })
    })
  },
)
