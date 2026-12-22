import { ASSOCIATION_TIMEZONE } from "@repo/models/Association"
import type { CommissionSummary } from "@repo/models/Payment"
import type { SelectQueryBuilder } from "kysely"
import { expressionBuilder } from "kysely"
import { jsonArrayFrom, jsonBuildObject } from "kysely/helpers/postgres"
import type { Database } from "../../tools/database/types.ts"
import type {
  DatabaseWithYearTotals,
  GetCommissionTotalsQueryInput,
} from "./getCommissionTotalsQuery.ts"
import { getCommissionTotalsQuery } from "./getCommissionTotalsQuery.ts"
import { getYearPaymentsQuery } from "./getYearPaymentsQuery.ts"

/**
 * One row per association. The caller narrows it to the associations it may read.
 */
export const getCommissionSummariesQuery = (
  input: GetCommissionTotalsQueryInput,
): SelectQueryBuilder<DatabaseWithYearTotals, "Association" | "YearTotals", CommissionSummary> => {
  const monthsQuery = getYearPaymentsQuery({
    expression: expressionBuilder<Database, "Association">(),
    year: input.year,
  })
    .select((expression) => {
      const { fn } = expression
      const currency = expression.ref("Payment.currency")
      return [
        fn<number>("date_part", [
          expression.val("month"),
          fn("timezone", [expression.val(ASSOCIATION_TIMEZONE), "Payment.paidAt"]),
        ]).as("month"),
        fn.countAll<number>().as("paymentsCount"),
        jsonBuildObject({ cents: fn.sum<number>("Payment.amountCents"), currency }).as(
          "paymentsTotal",
        ),
        jsonBuildObject({ cents: fn.sum<number>("Payment.commissionCents"), currency }).as(
          "commissions",
        ),
      ]
    })
    .groupBy(["month", "Payment.currency"])
    .orderBy("month", "asc")

  return getCommissionTotalsQuery(input).select((expression) => {
    return [
      jsonBuildObject({
        cents: expression.ref("Association.hostingFeeCents"),
        currency: expression.ref("Association.hostingFeeCurrency"),
      }).as("hostingFee"),
      jsonArrayFrom(monthsQuery).as("byMonth"),
    ]
  })
}
