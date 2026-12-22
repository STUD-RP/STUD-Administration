import type { MonthYear } from "@repo/utils/date"
import type { ExpressionBuilder, SelectQueryBuilder } from "kysely"
import type { Database } from "../../tools/database/types.ts"
import { getPaymentYearBounds } from "./getPaymentYearBounds.ts"

export interface GetYearPaymentsQueryInput {
  expression: ExpressionBuilder<Database, "Association">
  year: MonthYear["year"]
}

/**
 * The payments of an association that count in a year, in the currency of the hosting fee their commissions are compared to.
 */
export const getYearPaymentsQuery = (
  input: GetYearPaymentsQueryInput,
): SelectQueryBuilder<Database, "Association" | "Payment", {}> => {
  const { expression, year } = input
  const { startDate, endDate } = getPaymentYearBounds(year)
  return expression
    .selectFrom("Payment")
    .whereRef("Payment.associationId", "=", "Association.id")
    .whereRef("Payment.currency", "=", "Association.hostingFeeCurrency")
    .where("Payment.status", "=", "succeeded")
    .where("Payment.paidAt", ">=", startDate)
    .where("Payment.paidAt", "<", endDate)
}
