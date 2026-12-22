import type { User } from "@repo/models/AuthUser"
import type { ExpressionBuilder, SelectQueryBuilder } from "kysely"
import type { Database } from "../../tools/database/types.ts"

export interface GetVisibleUserAssociationsQueryInput {
  expression: ExpressionBuilder<Database, "User">
  authenticatedUser: Pick<User, "id" | "role">
}

/**
 * The associations of the "User" row in scope that the authenticated user manages.
 */
export const getVisibleUserAssociationsQuery = (
  input: GetVisibleUserAssociationsQueryInput,
): SelectQueryBuilder<Database, "User" | "UserAssociation" | "Association", {}> => {
  const { expression, authenticatedUser } = input
  const userAssociationsQuery = expression
    .selectFrom("UserAssociation")
    .innerJoin("Association", "Association.id", "UserAssociation.associationId")
    .whereRef("UserAssociation.userId", "=", "User.id")
  if (authenticatedUser.role === "superAdministrator") {
    return userAssociationsQuery
  }
  return userAssociationsQuery.where(
    "UserAssociation.associationId",
    "in",
    expression
      .selectFrom("UserAssociation as AuthenticatedUserAssociation")
      .select("AuthenticatedUserAssociation.associationId")
      .where("AuthenticatedUserAssociation.userId", "=", authenticatedUser.id),
  )
}
