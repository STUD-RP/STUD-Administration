import type { Expression, ExpressionBuilder, SqlBool } from "kysely"
import type { GetAuthOutput } from "../AuthUser/getAuth.ts"
import type { Database } from "../../tools/database/types.ts"

export interface GetManagedAssociationsConditionInput {
  expression: ExpressionBuilder<Database, "Association">
  auth: NonNullable<GetAuthOutput>
}

/**
 * A super administrator manages every association, so the condition narrows nothing. An association administrator manages only the associations assigned to them.
 */
export const getManagedAssociationsCondition = (
  input: GetManagedAssociationsConditionInput,
): Expression<SqlBool> | null => {
  const { expression, auth } = input
  if (auth.role === "superAdministrator") {
    return null
  }
  return expression(
    "Association.id",
    "in",
    expression
      .selectFrom("UserAssociation")
      .select("UserAssociation.associationId")
      .where("UserAssociation.userId", "=", auth.authJWT.userId),
  )
}
