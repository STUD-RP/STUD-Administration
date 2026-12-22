import type { AccountingPeriod } from "@repo/models/AccountingEntry"
import type { Association } from "@repo/models/Association"
import type { AuthState } from "@repo/models/AuthUser"
import { getPaymentYear } from "@repo/models/Payment"
import { useQuery } from "@tanstack/react-query"
import { useNow } from "use-intl"
import { apiClientQuery } from "../../../../configuration.ts"
import type { PaymentYearFilter } from "../../../../DataDisplay/Payment/paymentYearFilter.ts"
import { useSearchNavigate } from "../../../../DataDisplay/Search/useSearchNavigate.ts"
import type { AssociationSummaryUIProps } from "./AssociationSummaryUI.tsx"

export interface AssociationSummarySearch extends AccountingPeriod {
  year: PaymentYearFilter
}

export interface UseAssociationSummaryInput {
  associationId: Association["id"]
  search: AssociationSummarySearch
  auth: Pick<AuthState, "authorization">
  isEnabled: boolean
}

export const useAssociationSummary = (
  input: UseAssociationSummaryInput,
): AssociationSummaryUIProps => {
  const { associationId, search, auth, isEnabled } = input
  const { accountingFrom, accountingTo } = search
  const { setSearch } = useSearchNavigate()

  const currentYear = getPaymentYear(useNow())
  const year = search.year ?? currentYear

  const headers = { authorization: auth.authorization }
  const params = { id: associationId }

  const commissionSummaryQuery = useQuery(
    apiClientQuery.association.getCommissionSummary.queryOptions({
      input: { headers, params, query: { year } },
      enabled: isEnabled,
    }),
  )
  const accountingSummaryQuery = useQuery(
    apiClientQuery.association.getAccountingSummary.queryOptions({
      input: { headers, params, query: { accountingFrom, accountingTo } },
      enabled: isEnabled,
    }),
  )

  return {
    year,
    yearMaximum: currentYear,
    onYearChange: (nextYear) => {
      setSearch({ year: nextYear })
    },
    commissionSummary: commissionSummaryQuery.data,
    isCommissionSummaryError: commissionSummaryQuery.isError,
    accountingRange: [accountingFrom, accountingTo],
    onAccountingRangeChange: ([nextAccountingFrom, nextAccountingTo]) => {
      setSearch({ accountingFrom: nextAccountingFrom, accountingTo: nextAccountingTo })
    },
    accountingSummary: accountingSummaryQuery.data,
    isAccountingSummaryError: accountingSummaryQuery.isError,
  }
}
