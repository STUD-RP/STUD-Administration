import { expressionBuilder } from "kysely"
import { getManagedAssociationsCondition } from "../../../domain/Association/getManagedAssociationsCondition.ts"
import { lockAuth } from "../../../domain/AuthUser/lockAuth.ts"
import { createTicket } from "../../../domain/Ticket/createTicket.ts"
import { authenticatedProcedure } from "../../../oRPC.ts"
import { database } from "../../../tools/database/database.ts"
import type { Database } from "../../../tools/database/types.ts"

export const ticketCreateRouter = authenticatedProcedure.ticket.create.handler(
  async ({ input, context }) => {
    const { associationId, ...ticket } = input.body

    return await database.transaction().execute(async (transaction) => {
      const auth = await lockAuth({ transaction, auth: context.auth })
      return await createTicket({
        transaction,
        associationId,
        associationCondition: getManagedAssociationsCondition({
          expression: expressionBuilder<Database, "Association">(),
          auth,
        }),
        ticket,
        authorId: auth.userId,
        modifiedBy: auth.userId,
        now: context.now,
      })
    })
  },
)
