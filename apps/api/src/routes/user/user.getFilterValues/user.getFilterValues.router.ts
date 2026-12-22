import { searchManagedAssociations } from "../../../domain/Association/searchManagedAssociations.ts"
import { authenticatedProcedure } from "../../../oRPC.ts"

export const userGetFilterValuesRouter = authenticatedProcedure.user.getFilterValues.handler(
  async ({ input, context }) => {
    return await searchManagedAssociations({ ...input.query, auth: context.auth })
  },
)
