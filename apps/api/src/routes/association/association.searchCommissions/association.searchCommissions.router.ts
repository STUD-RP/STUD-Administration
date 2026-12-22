import { calculatePaginationOffset, SORT_BY_TIE_BREAKER } from "@repo/models/Entity"
import { CURRENCY_DEFAULT } from "@repo/models/I18n"
import type { CommissionSortableField } from "@repo/models/Payment"
import type { AliasableExpression } from "kysely"
import { expressionBuilder } from "kysely"
import { getManagedAssociationsCondition } from "../../../domain/Association/getManagedAssociationsCondition.ts"
import type { DatabaseWithYearTotals } from "../../../domain/Payment/getCommissionTotalsQuery.ts"
import { getCommissionTotalsQuery } from "../../../domain/Payment/getCommissionTotalsQuery.ts"
import { getPaymentYearBounds } from "../../../domain/Payment/getPaymentYearBounds.ts"
import { authenticatedProcedure } from "../../../oRPC.ts"
import { database, searchStringExpression } from "../../../tools/database/database.ts"
import { getOrderByDirection } from "../../../tools/database/search.ts"
import type { Database } from "../../../tools/database/types.ts"

const COLUMN_BY_SORTABLE_FIELD = {
  name: "Association.name",
  status: "Association.status",
  paymentsCount: "YearTotals.paymentsCount",
  paymentsTotal: "YearTotals.paymentsTotalCents",
  commissions: "YearTotals.commissionsCents",
  hostingFeeDue: "YearTotals.hostingFeeDueCents",
} as const satisfies Record<CommissionSortableField, string>

/** The sum of a "bigint" column is a "numeric", which reads as a string. */
const getSumExpression = (
  column: `YearTotals.${keyof DatabaseWithYearTotals["YearTotals"]}`,
): AliasableExpression<number> => {
  const expression = expressionBuilder<DatabaseWithYearTotals, "YearTotals">()
  return expression.cast<number>(
    expression.fn.coalesce(expression.fn.sum(column), expression.val(0)),
    "bigint",
  )
}

export const associationSearchCommissionsRouter =
  authenticatedProcedure.association.searchCommissions.handler(async ({ input, context }) => {
    const { year, query, page, perPage, sortBy, sortDirection } = input.query

    const { endDate: yearEndDate } = getPaymentYearBounds(year)
    let commissionsQuery = getCommissionTotalsQuery({ database, year }).where((expression) => {
      const isCreatedBeforeYearEnd = expression("Association.createdAt", "<", yearEndDate)
      const hasPayments = expression("YearTotals.paymentsCount", ">", 0)
      return expression.or([isCreatedBeforeYearEnd, hasPayments])
    })

    const managedAssociationsCondition = getManagedAssociationsCondition({
      expression: expressionBuilder<Database, "Association">(),
      auth: context.auth,
    })
    if (managedAssociationsCondition != null) {
      commissionsQuery = commissionsQuery.where(managedAssociationsCondition)
    }
    if (query != null) {
      commissionsQuery = commissionsQuery.where(
        searchStringExpression<"Association">({ query, column: "Association.name" }),
      )
    }

    const [items, totals] = await Promise.all([
      commissionsQuery
        .select(["Association.id", "Association.name", "Association.status"])
        .orderBy(COLUMN_BY_SORTABLE_FIELD[sortBy], getOrderByDirection(sortDirection))
        .orderBy(`Association.${SORT_BY_TIE_BREAKER}`, "desc")
        .limit(perPage)
        .offset(calculatePaginationOffset({ page, perPage }))
        .execute(),
      commissionsQuery
        .clearSelect()
        .select((expression) => {
          return [
            expression.fn.countAll<number>().as("totalItems"),
            getSumExpression("YearTotals.paymentsCount").as("paymentsCount"),
            getSumExpression("YearTotals.paymentsTotalCents").as("paymentsTotalCents"),
            getSumExpression("YearTotals.commissionsCents").as("commissionsCents"),
            getSumExpression("YearTotals.hostingFeeDueCents").as("hostingFeeDueCents"),
          ]
        })
        .executeTakeFirstOrThrow(),
    ])

    return {
      items,
      totalItems: totals.totalItems,
      perPage,
      totals: {
        paymentsCount: totals.paymentsCount,
        paymentsTotal: { cents: totals.paymentsTotalCents, currency: CURRENCY_DEFAULT },
        commissions: { cents: totals.commissionsCents, currency: CURRENCY_DEFAULT },
        hostingFeeDue: { cents: totals.hostingFeeDueCents, currency: CURRENCY_DEFAULT },
      },
    }
  })
