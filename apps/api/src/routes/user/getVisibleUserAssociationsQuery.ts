import type { ExpressionBuilder, SelectQueryBuilder } from "kysely"
import { expressionBuilder } from "kysely"
import type { GetManagedAssociationsConditionInput } from "../../domain/Association/getManagedAssociationsCondition.ts"
import { getManagedAssociationsCondition } from "../../domain/Association/getManagedAssociationsCondition.ts"
import type { Database } from "../../tools/database/types.ts"

export interface GetVisibleUserAssociationsQueryInput {
  expression: ExpressionBuilder<Database, "User">
  auth: GetManagedAssociationsConditionInput["auth"]
}

/**
 * The associations of the "User" row in scope that the authenticated user manages.
 */
export const getVisibleUserAssociationsQuery = (
  input: GetVisibleUserAssociationsQueryInput,
): SelectQueryBuilder<Database, "User" | "UserAssociation" | "Association", {}> => {
  const { expression, auth } = input
  const userAssociationsQuery = expression
    .selectFrom("UserAssociation")
    .innerJoin("Association", "Association.id", "UserAssociation.associationId")
    .whereRef("UserAssociation.userId", "=", "User.id")
  const managedAssociationsCondition = getManagedAssociationsCondition({
    expression: expressionBuilder<Database, "Association">(),
    auth,
  })
  if (managedAssociationsCondition == null) {
    return userAssociationsQuery
  }
  return userAssociationsQuery.where(managedAssociationsCondition)
}
