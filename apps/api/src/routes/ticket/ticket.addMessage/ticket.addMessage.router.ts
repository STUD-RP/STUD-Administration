import { expressionBuilder } from "kysely"
import { getManagedAssociationsCondition } from "../../../domain/Association/getManagedAssociationsCondition.ts"
import { lockAuth } from "../../../domain/AuthUser/lockAuth.ts"
import { addTicketMessage } from "../../../domain/Ticket/addTicketMessage.ts"
import { authenticatedProcedure } from "../../../oRPC.ts"
import { database } from "../../../tools/database/database.ts"
import type { Database } from "../../../tools/database/types.ts"

export const ticketAddMessageRouter = authenticatedProcedure.ticket.addMessage.handler(
  async ({ input, context }) => {
    await database.transaction().execute(async (transaction) => {
      const auth = await lockAuth({ transaction, auth: context.auth })
      await addTicketMessage({
        transaction,
        ticketId: input.params.id,
        associationCondition: getManagedAssociationsCondition({
          expression: expressionBuilder<Database, "Association">(),
          auth,
        }),
        message: input.body,
        authorId: auth.userId,
        requestId: null,
        now: context.now,
      })
    })
  },
)
