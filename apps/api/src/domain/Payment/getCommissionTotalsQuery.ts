import type { CommissionTotals } from "@repo/models/Payment"
import type { MonthYear } from "@repo/utils/date"
import type { Kysely, SelectQueryBuilder } from "kysely"
import { jsonBuildObject } from "kysely/helpers/postgres"
import type { Database } from "../../tools/database/types.ts"
import { getYearPaymentsQuery } from "./getYearPaymentsQuery.ts"

export interface DatabaseWithYearTotals extends Database {
  YearTotals: {
    paymentsCount: number
    paymentsTotalCents: number
    commissionsCents: number
    hostingFeeDueCents: number
  }
}

export interface GetCommissionTotalsQueryInput {
  database: Kysely<Database>
  year: MonthYear["year"]
}

/**
 * One row per association, even without a payment in the year. The caller narrows it to the associations it may read.
 */
export const getCommissionTotalsQuery = (
  input: GetCommissionTotalsQueryInput,
): SelectQueryBuilder<DatabaseWithYearTotals, "Association" | "YearTotals", CommissionTotals> => {
  const { database, year } = input
  return database
    .selectFrom("Association")
    .innerJoinLateral(
      (expression) => {
        return getYearPaymentsQuery({ expression, year })
          .select((paymentExpression) => {
            const { fn } = paymentExpression
            const zero = paymentExpression.val(0)
            const hostingFeeCents = paymentExpression.ref("Association.hostingFeeCents")
            const commissionsCents = fn.coalesce(fn.sum<number>("Payment.commissionCents"), zero)
            return [
              fn.countAll<number>().as("paymentsCount"),
              fn.coalesce(fn.sum<number>("Payment.amountCents"), zero).as("paymentsTotalCents"),
              commissionsCents.as("commissionsCents"),
              paymentExpression
                .case()
                .when(commissionsCents, ">=", hostingFeeCents)
                .then(0)
                .else(hostingFeeCents)
                .end()
                .as("hostingFeeDueCents"),
            ]
          })
          .as("YearTotals")
      },
      (join) => {
        return join.onTrue()
      },
    )
    .select((expression) => {
      const currency = expression.ref("Association.hostingFeeCurrency")
      return [
        "YearTotals.paymentsCount",
        jsonBuildObject({ cents: expression.ref("YearTotals.paymentsTotalCents"), currency }).as(
          "paymentsTotal",
        ),
        jsonBuildObject({ cents: expression.ref("YearTotals.commissionsCents"), currency }).as(
          "commissions",
        ),
        jsonBuildObject({ cents: expression.ref("YearTotals.hostingFeeDueCents"), currency }).as(
          "hostingFeeDue",
        ),
      ]
    })
}
