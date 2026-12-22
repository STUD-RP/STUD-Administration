import { assertSuperAdministrator } from "../../../domain/AuthUser/assertSuperAdministrator.ts"
import { updateTicketStatus } from "../../../domain/Ticket/updateTicketStatus.ts"
import { authenticatedProcedure } from "../../../oRPC.ts"
import { database } from "../../../tools/database/database.ts"

export const ticketUpdateStatusRouter = authenticatedProcedure.ticket.updateStatus.handler(
  async ({ input, context }) => {
    const authenticatedUserId = context.auth.userId

    await database.transaction().execute(async (transaction) => {
      await assertSuperAdministrator({
        transaction,
        userId: authenticatedUserId,
        action: "changes the status of tickets",
      })
      await updateTicketStatus({
        transaction,
        ticketId: input.params.id,
        associationCondition: null,
        status: input.body.status,
        modifiedBy: authenticatedUserId,
        requestId: null,
        now: context.now,
      })
    })
  },
)
