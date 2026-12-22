import { ORPCError } from "@orpc/server"
import type { Entity } from "@repo/models/Entity"
import type { LogDataScope } from "@repo/models/LogData"
import { ASSOCIATION_BANK_SETTINGS_LOG_DATA_FIELDS } from "@repo/models/LogData"
import { assertUnreachable } from "@repo/utils/function"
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
  const managedTicketsQuery = database
    .selectFrom("Ticket")
    .select("Ticket.id")
    .where("Ticket.associationId", "in", managedAssociationsQuery)
  const notBankSettingsCondition = expression.or([
    expression("LogData.field", "is", null),
    expression("LogData.field", "not in", ASSOCIATION_BANK_SETTINGS_LOG_DATA_FIELDS),
  ])
  if (scope == null) {
    return expression.and([
      notBankSettingsCondition,
      expression.or([
        expression.and([
          expression("LogData.table", "=", "Association"),
          expression("LogData.entityId", "in", managedAssociationsQuery),
        ]),
        expression.and([
          expression("LogData.table", "=", "Ticket"),
          expression("LogData.entityId", "in", managedTicketsQuery),
        ]),
      ]),
    ])
  }

  const getEntity = async (): Promise<Entity | undefined> => {
    switch (scope.entityTable) {
      case "User": {
        throw new ORPCError("FORBIDDEN", {
          message: 'Only a "superAdministrator" reads the history of users.',
        })
      }
      case "Association": {
        return await managedAssociationsQuery
          .where("Association.id", "=", scope.entityId)
          .executeTakeFirst()
      }
      case "Ticket": {
        return await managedTicketsQuery.where("Ticket.id", "=", scope.entityId).executeTakeFirst()
      }
      default: {
        return assertUnreachable(scope.entityTable)
      }
    }
  }
  const entity = await getEntity()
  if (entity == null) {
    throw new ORPCError("NOT_FOUND", {
      message: `${scope.entityTable} "${scope.entityId}" does not exist.`,
    })
  }
  return expression.and([scopeCondition, notBankSettingsCondition])
}
