import type { AuthState } from "@repo/models/AuthUser"
import type { CommissionSearchQuery, CommissionSortableField } from "@repo/models/Payment"
import { getPaymentYear } from "@repo/models/Payment"
import { useQuery } from "@tanstack/react-query"
import { useNow, useTranslations } from "use-intl"
import { apiClientQuery } from "../../../../configuration.ts"
import type { PaymentYearFilter } from "../../../../DataDisplay/Payment/paymentYearFilter.ts"
import { SearchInputQuery } from "../../../../DataDisplay/Search/SearchInputQuery.tsx"
import { useDataWithPagination } from "../../../../DataDisplay/Search/useDataWithPagination.ts"
import { useSearchNavigate } from "../../../../DataDisplay/Search/useSearchNavigate.ts"
import { FormYearStepper } from "../../../../Design/Form/FormYearStepper.tsx"
import { Header } from "../../../../Layout/HeaderSidebar/Header.tsx"
import { CommissionSearchUI } from "./CommissionSearchUI.tsx"

export interface CommissionSearchProps {
  yearFilter: PaymentYearFilter
  search: CommissionSearchQuery
  auth: Pick<AuthState, "authorization">
}

export const CommissionSearch: React.FC<CommissionSearchProps> = (props) => {
  const { yearFilter, search, auth } = props
  const t = useTranslations()
  const { goToPage, onQueryChange, onSortChange, setSearch } =
    useSearchNavigate<CommissionSortableField>()

  const currentYear = getPaymentYear(useNow())
  const year = yearFilter ?? currentYear

  const commissionSearchQuery = useQuery(
    apiClientQuery.association.searchCommissions.queryOptions({
      input: {
        headers: { authorization: auth.authorization },
        query: { ...search, year },
      },
    }),
  )
  const { items, paginationInformation } = useDataWithPagination({
    data: commissionSearchQuery.data,
    page: search.page,
  })

  return (
    <>
      <Header
        title={t("Payment.commissions")}
        content={
          <>
            <SearchInputQuery
              query={search.query}
              onQueryChange={onQueryChange}
              placeholder={t("Payment.searchPlaceholder")}
              className="w-full max-w-60"
            />
            <FormYearStepper
              year={year}
              yearMaximum={currentYear}
              onYearChange={(nextYear) => {
                setSearch({ year: nextYear })
              }}
            />
          </>
        }
      />
      <CommissionSearchUI
        year={year}
        items={items}
        totals={commissionSearchQuery.data?.totals}
        paginationInformation={paginationInformation}
        isLoading={commissionSearchQuery.isPending}
        isError={commissionSearchQuery.isError}
        query={search.query}
        sortBy={search.sortBy}
        sortDirection={search.sortDirection}
        onSortChange={onSortChange}
        goToPage={goToPage}
      />
    </>
  )
}
