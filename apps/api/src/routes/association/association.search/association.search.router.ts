import { authenticatedProcedure } from "../../../oRPC.ts"
import { database } from "../../../tools/database/database.ts"

export const associationSearchRouter = authenticatedProcedure.association.search.handler(
  async ({ context }) => {
    let associationsQuery = database
      .selectFrom("Association")
      .select(["Association.id", "Association.name"])
      .orderBy("Association.name", "asc")

    if (context.auth.role !== "superAdministrator") {
      associationsQuery = associationsQuery.where("Association.id", "in", (expression) => {
        return expression
          .selectFrom("UserAssociation")
          .select("UserAssociation.associationId")
          .where("UserAssociation.userId", "=", context.auth.authJWT.userId)
      })
    }

    const items = await associationsQuery.execute()
    return { items }
  },
)
