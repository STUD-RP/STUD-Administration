import { getTicketById } from "../getTicketById.ts"
import { requireAccess, v1Procedure } from "../procedures.ts"

export const getTicketRouter = v1Procedure
  .use(requireAccess("BUREAU", "STUDRP_ADMIN"))
  .getTicket.handler(async ({ input }) => {
    const { association, ticketId } = input.params
    return await getTicketById({ ticketId, associationSlug: association })
  })
