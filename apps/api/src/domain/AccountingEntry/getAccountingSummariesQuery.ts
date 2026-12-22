import type { AccountingPeriod, AccountingSummary } from "@repo/models/AccountingEntry"
import type { Kysely, SelectQueryBuilder } from "kysely"
import { jsonArrayFrom, jsonBuildObject } from "kysely/helpers/postgres"
import type { Database } from "../../tools/database/types.ts"

export interface GetAccountingSummariesQueryInput extends AccountingPeriod {
  database: Kysely<Database>
}

/**
 * One row per association. The caller narrows it to the associations it may read.
 */
export const getAccountingSummariesQuery = (
  input: GetAccountingSummariesQueryInput,
): SelectQueryBuilder<Database, "Association", AccountingSummary> => {
  const { database, accountingFrom, accountingTo } = input
  return database.selectFrom("Association").select((expression) => {
    let journalsQuery = expression
      .selectFrom("AccountingEntry")
      .select((entryExpression) => {
        return [
          "AccountingEntry.journal",
          entryExpression.fn.countAll<number>().as("entriesCount"),
          jsonBuildObject({
            cents: entryExpression.fn.sum<number>("AccountingEntry.totalDebitCents"),
            currency: entryExpression.ref("AccountingEntry.totalDebitCurrency"),
          }).as("totalDebit"),
        ]
      })
      .whereRef("AccountingEntry.associationId", "=", "Association.id")
      .groupBy(["AccountingEntry.journal", "AccountingEntry.totalDebitCurrency"])
      .orderBy("AccountingEntry.journal", "asc")
    if (accountingFrom != null) {
      journalsQuery = journalsQuery.where("AccountingEntry.date", ">=", accountingFrom)
    }
    if (accountingTo != null) {
      journalsQuery = journalsQuery.where("AccountingEntry.date", "<=", accountingTo)
    }
    return jsonArrayFrom(journalsQuery).as("byJournal")
  })
}
