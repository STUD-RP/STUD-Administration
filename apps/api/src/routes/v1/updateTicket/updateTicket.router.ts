import { TICKET_STATUS_BY_STATUS_V1 } from "@repo/models/TicketV1"
import { updateTicketStatus } from "../../../domain/Ticket/updateTicketStatus.ts"
import { database } from "../../../tools/database/database.ts"
import { getAssociationSlugCondition } from "../getAssociationSlugCondition.ts"
import { getModifiedBy } from "../getModifiedBy.ts"
import { getTicketById } from "../getTicketById.ts"
import { requireAccess, v1Procedure } from "../procedures.ts"

export const updateTicketRouter = v1Procedure
  .use(requireAccess("STUDRP_ADMIN"))
  .updateTicket.handler(async ({ input, context }) => {
    const { association, ticketId } = input.params
    const { caller, requestId, now } = context

    const modifiedBy = await getModifiedBy(caller)
    await database.transaction().execute(async (transaction) => {
      await updateTicketStatus({
        transaction,
        ticketId,
        associationCondition: getAssociationSlugCondition(association),
        status: TICKET_STATUS_BY_STATUS_V1[input.body.status],
        modifiedBy,
        requestId,
        now,
      })
    })
    return await getTicketById({ ticketId, associationSlug: association })
  })
