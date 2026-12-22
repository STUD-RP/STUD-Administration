import type { MonthYear } from "@repo/utils/date"
import { getMonthYearKey } from "@repo/utils/date"
import * as z from "zod"
import type { CommissionSummary } from "./Payment.ts"

/**
 * @see https://github.com/STUD-RP/api-gateway/blob/main/contracts/admin.openapi.yaml
 */
export const CommissionSummaryV1ZodObject = z.object({
  year: z.int(),
  transactionsCount: z.int(),
  transactionsTotalCents: z.int(),
  commissionsCents: z.int(),
  hostingFeeCents: z.int(),
  hostingFeeDueCents: z.int(),
  byMonth: z.array(
    z.object({
      month: z.string(),
      transactionsTotalCents: z.int(),
      commissionsCents: z.int(),
    }),
  ),
})
export type CommissionSummaryV1 = z.infer<typeof CommissionSummaryV1ZodObject>

export const getCommissionSummaryV1 = (
  summary: CommissionSummary & Pick<MonthYear, "year">,
): CommissionSummaryV1 => {
  const { year, paymentsCount, paymentsTotal, commissions, hostingFee, hostingFeeDue, byMonth } =
    summary
  return {
    year,
    transactionsCount: paymentsCount,
    transactionsTotalCents: paymentsTotal.cents,
    commissionsCents: commissions.cents,
    hostingFeeCents: hostingFee.cents,
    hostingFeeDueCents: hostingFeeDue.cents,
    byMonth: byMonth.map((commissionMonth) => {
      return {
        month: getMonthYearKey({ year, month: commissionMonth.month }),
        transactionsTotalCents: commissionMonth.paymentsTotal.cents,
        commissionsCents: commissionMonth.commissions.cents,
      }
    }),
  }
}
