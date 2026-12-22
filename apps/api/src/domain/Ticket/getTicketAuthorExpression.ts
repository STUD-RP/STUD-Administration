import type { TicketAuthor } from "@repo/models/Ticket"
import type { AliasableExpression } from "kysely"
import { expressionBuilder } from "kysely"
import { jsonBuildObject, jsonObjectFrom } from "kysely/helpers/postgres"
import type { Database } from "../../tools/database/types.ts"

export const getTicketAuthorExpression = (
  table: "Ticket" | "TicketMessage",
): AliasableExpression<TicketAuthor> => {
  const expression = expressionBuilder<Database, "Ticket" | "TicketMessage">()
  return jsonBuildObject({
    id: expression.ref(`${table}.authorId`),
    user: jsonObjectFrom(
      expression
        .selectFrom("User")
        .select(["User.displayName", "User.email", "User.role"])
        .whereRef("User.id", "=", `${table}.authorId`),
    ),
  })
}
