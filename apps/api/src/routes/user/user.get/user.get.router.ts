import { ORPCError } from "@orpc/server"
import { expressionBuilder } from "kysely"
import { jsonArrayFrom } from "kysely/helpers/postgres"
import { authenticatedProcedure } from "../../../oRPC.ts"
import { database } from "../../../tools/database/database.ts"
import type { Database } from "../../../tools/database/types.ts"
import { getVisibleUserAssociationsQuery } from "../getVisibleUserAssociationsQuery.ts"

export const userGetRouter = authenticatedProcedure.user.get.handler(async ({ input, context }) => {
  const { id } = input.params
  const authenticatedUser = { id: context.auth.authJWT.userId, role: context.auth.role }
  const expression = expressionBuilder<Database, "User">()

  let userQuery = database
    .selectFrom("User")
    .select([
      "User.id",
      "User.displayName",
      "User.email",
      "User.role",
      jsonArrayFrom(
        getVisibleUserAssociationsQuery({ expression, authenticatedUser })
          .select(["Association.id", "Association.name"])
          .orderBy("Association.name", "asc"),
      ).as("associations"),
    ])
    .where("User.id", "=", id)
  if (authenticatedUser.role !== "superAdministrator") {
    userQuery = userQuery.where(
      expression.exists(
        getVisibleUserAssociationsQuery({ expression, authenticatedUser }).select(
          "UserAssociation.userId",
        ),
      ),
    )
  }

  const user = await userQuery.executeTakeFirst()
  if (user == null) {
    throw new ORPCError("NOT_FOUND", { message: `User "${id}" does not exist.` })
  }
  return user
})
