import { searchManagedAssociations } from "../../../domain/Association/searchManagedAssociations.ts"
import { authenticatedProcedure } from "../../../oRPC.ts"

export const ticketGetFilterValuesRouter = authenticatedProcedure.ticket.getFilterValues.handler(
  async ({ input, context }) => {
    return await searchManagedAssociations({ ...input.query, auth: context.auth })
  },
)
