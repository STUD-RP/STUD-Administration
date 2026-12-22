import { assertSuperAdministrator } from "../../../domain/AuthUser/assertSuperAdministrator.ts"
import { inviteUser } from "../../../domain/AuthUser/inviteUser.ts"
import { authenticatedProcedure } from "../../../oRPC.ts"
import { database } from "../../../tools/database/database.ts"

export const userCreateRouter = authenticatedProcedure.user.create.handler(
  async ({ input, context }) => {
    const authenticatedUserId = context.auth.userId

    return await database.transaction().execute(async (transaction) => {
      await assertSuperAdministrator({
        transaction,
        userId: authenticatedUserId,
        action: "creates users",
      })
      const { id } = await inviteUser({
        transaction,
        user: input.body,
        invitationPending: "send again",
        modifiedBy: authenticatedUserId,
      })
      return { id }
    })
  },
)
