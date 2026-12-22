import { getTicketCreateFromV1 } from "@repo/models/TicketV1"
import { createTicket } from "../../../domain/Ticket/createTicket.ts"
import { database } from "../../../tools/database/database.ts"
import { getAssociationBySlug } from "../getAssociationBySlug.ts"
import { getModifiedBy } from "../getModifiedBy.ts"
import { getTicketById } from "../getTicketById.ts"
import { requireAccess, v1Procedure } from "../procedures.ts"

export const createTicketRouter = v1Procedure
  .use(requireAccess("BUREAU"))
  .createTicket.handler(async ({ input, context }) => {
    const { caller, now } = context
    const [{ id: associationId, slug }, modifiedBy] = await Promise.all([
      getAssociationBySlug(input.params.association),
      getModifiedBy(caller),
    ])

    const { id } = await database.transaction().execute(async (transaction) => {
      return await createTicket({
        transaction,
        associationId,
        associationCondition: null,
        ticket: getTicketCreateFromV1(input.body),
        authorId: caller.id,
        modifiedBy,
        now,
      })
    })
    return await getTicketById({ ticketId: id, associationSlug: slug })
  })
