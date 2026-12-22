import { getTicketMessageV1 } from "@repo/models/TicketV1"
import { addTicketMessage } from "../../../domain/Ticket/addTicketMessage.ts"
import { database } from "../../../tools/database/database.ts"
import { getAssociationSlugCondition } from "../getAssociationSlugCondition.ts"
import { requireAccess, v1Procedure } from "../procedures.ts"

export const addTicketMessageRouter = v1Procedure
  .use(requireAccess("BUREAU", "STUDRP_ADMIN"))
  .addTicketMessage.handler(async ({ input, context }) => {
    const { association, ticketId } = input.params
    const { caller, requestId, now } = context

    const message = await database.transaction().execute(async (transaction) => {
      return await addTicketMessage({
        transaction,
        ticketId,
        associationCondition: getAssociationSlugCondition(association),
        message: input.body,
        authorId: caller.id,
        requestId,
        now,
      })
    })
    return getTicketMessageV1(message)
  })
