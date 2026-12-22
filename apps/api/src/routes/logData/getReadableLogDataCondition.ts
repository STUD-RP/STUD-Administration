import { ORPCError } from "@orpc/server"
import type { LogDataScope } from "@repo/models/LogData"
import { ASSOCIATION_BANK_SETTINGS_LOG_DATA_FIELDS } from "@repo/models/LogData"
import type { Expression, ExpressionBuilder, SqlBool } from "kysely"
import { expressionBuilder } from "kysely"
import type { GetManagedAssociationsConditionInput } from "../../domain/Association/getManagedAssociationsCondition.ts"
import { getManagedAssociationsCondition } from "../../domain/Association/getManagedAssociationsCondition.ts"
import { database } from "../../tools/database/database.ts"
import type { Database } from "../../tools/database/types.ts"

export interface GetReadableLogDataConditionInput {
  expression: ExpressionBuilder<Database, "LogData">
  auth: GetManagedAssociationsConditionInput["auth"]
  scope: LogDataScope | null
}

/**
 * The history of a user names every association they had, including those an association administrator does not manage, so only a super administrator reads it. The same goes for the changes of the bank settings of an association.
 */
export const getReadableLogDataCondition = async (
  input: GetReadableLogDataConditionInput,
): Promise<Expression<SqlBool>> => {
  const { expression, auth, scope } = input

  const scopeCondition = expression.and(
    scope == null
      ? []
      : [
          expression("LogData.table", "=", scope.entityTable),
          expression("LogData.entityId", "=", scope.entityId),
        ],
  )
  const managedAssociationsCondition = getManagedAssociationsCondition({
    expression: expressionBuilder<Database, "Association">(),
    auth,
  })
  if (managedAssociationsCondition == null) {
    return scopeCondition
  }

  const managedAssociationsQuery = database
    .selectFrom("Association")
    .select("Association.id")
    .where(managedAssociationsCondition)
  const notBankSettingsCondition = expression.or([
    expression("LogData.field", "is", null),
    expression("LogData.field", "not in", ASSOCIATION_BANK_SETTINGS_LOG_DATA_FIELDS),
  ])
  if (scope == null) {
    return expression.and([
      notBankSettingsCondition,
      expression("LogData.table", "=", "Association"),
      expression("LogData.entityId", "in", managedAssociationsQuery),
    ])
  }

  if (scope.entityTable === "User") {
    throw new ORPCError("FORBIDDEN", {
      message: 'Only a "superAdministrator" reads the history of users.',
    })
  }
  const association = await managedAssociationsQuery
    .where("Association.id", "=", scope.entityId)
    .executeTakeFirst()
  if (association == null) {
    throw new ORPCError("NOT_FOUND", { message: `Association "${scope.entityId}" does not exist.` })
  }
  return expression.and([scopeCondition, notBankSettingsCondition])
}
