import type { PaginationInformation, SortDirection } from "@repo/models/Entity"
import type { Price } from "@repo/models/I18n"
import type {
  CommissionSearchInput,
  CommissionSearchItem,
  CommissionSortableField,
  CommissionTotals,
} from "@repo/models/Payment"
import { COMMISSION_SORTABLE_FIELDS } from "@repo/models/Payment"
import { noop } from "@repo/utils/function"
import { Link } from "@tanstack/react-router"
import { useMemo } from "react"
import { useFormatter, useTranslations } from "use-intl"
import { AssociationStatusBadge } from "../../../../DataDisplay/Association/AssociationStatusBadge/AssociationStatusBadge.tsx"
import { CommissionTotalsDisplay } from "../../../../DataDisplay/Payment/CommissionTotalsDisplay/CommissionTotalsDisplay.tsx"
import type { SearchColumn, SearchGrouping } from "../../../../DataDisplay/Search/Search.ts"
import {
  SearchActionGroup,
  SearchActionsContainer,
  SearchMainLayout,
} from "../../../../DataDisplay/Search/SearchActionsContainer.tsx"
import { SearchProvider } from "../../../../DataDisplay/Search/SearchContext.tsx"
import { SearchEmpty } from "../../../../DataDisplay/Search/SearchEmpty.tsx"
import { SearchPagination } from "../../../../DataDisplay/Search/SearchPagination.tsx"
import { SearchTable } from "../../../../DataDisplay/Search/SearchTable.tsx"
import { useSearchSort } from "../../../../DataDisplay/Search/useSearchSort.ts"
import { Button } from "../../../../Design/Button/Button.tsx"
import { PriceDisplay } from "../../../../i18n/PriceDisplay/PriceDisplay.tsx"

const GROUPING_NONE: SearchGrouping = {
  groupableColumnIds: [],
  groupBy: null,
  setGroupBy: noop,
}

export interface CommissionSearchUIProps {
  year: CommissionSearchInput["year"]
  items: CommissionSearchItem[]

  /** `undefined` until they are loaded. */
  totals: CommissionTotals | undefined

  paginationInformation: PaginationInformation
  isLoading: boolean
  isError: boolean

  query: CommissionSearchInput["query"]

  sortBy: CommissionSortableField
  sortDirection: SortDirection
  onSortChange: (sort: { sortBy: CommissionSortableField; sortDirection: SortDirection }) => void

  goToPage: (page: number) => void
}

export const CommissionSearchUI: React.FC<CommissionSearchUIProps> = (props) => {
  const {
    year,
    items,
    totals,
    paginationInformation,
    isLoading,
    isError,
    query,
    sortBy,
    sortDirection,
    onSortChange,
    goToPage,
  } = props
  const t = useTranslations()
  const format = useFormatter()

  const columns = useMemo((): Array<SearchColumn<CommissionSearchItem>> => {
    return [
      {
        accessorKey: "name",
        header: t("Association.label"),
        cell: ({ row, getValue }) => {
          return (
            <Button variant="link" className="inline-block text-left align-bottom" asChild>
              <Link
                to="/user/associations/$associationId"
                params={{ associationId: row.original.id }}
                search={{ tab: "summary", year }}
              >
                {getValue<CommissionSearchItem["name"]>()}
              </Link>
            </Button>
          )
        },
      },
      {
        accessorKey: "status",
        header: t("Association.status.label"),
        cell: ({ getValue }) => {
          return <AssociationStatusBadge status={getValue<CommissionSearchItem["status"]>()} />
        },
      },
      {
        accessorKey: "paymentsCount",
        header: t("Payment.paymentsCount"),
        cell: ({ getValue }) => {
          return (
            <span className="tabular-nums">
              {format.number(getValue<CommissionSearchItem["paymentsCount"]>())}
            </span>
          )
        },
      },
      ...(["paymentsTotal", "commissions", "hostingFeeDue"] as const).map((field) => {
        return {
          accessorKey: field,
          header: t(`Payment.${field}`),
          cell: ({ getValue }) => {
            return <PriceDisplay price={getValue<Price>()} className="tabular-nums" />
          },
        } satisfies SearchColumn<CommissionSearchItem>
      }),
    ]
  }, [year, format, t])

  const sort = useSearchSort({
    sortableColumnIds: COMMISSION_SORTABLE_FIELDS,
    sortBy,
    sortDirection,
    onSortChange,
  })

  return (
    <SearchMainLayout>
      {isError ? <></> : <CommissionTotalsDisplay totals={totals} />}

      <SearchProvider
        preferencesKey="commission.search.preferences"
        columns={columns}
        sort={sort}
        grouping={GROUPING_NONE}
        paginationInformation={paginationInformation}
        isLoading={isLoading}
        isError={isError}
      >
        <SearchTable
          items={items}
          columns={columns}
          emptyState={<SearchEmpty query={query} hasActiveFilters={false} onFiltersReset={noop} />}
        />

        <SearchActionsContainer>
          <SearchActionGroup />

          <SearchPagination
            paginationInformation={paginationInformation}
            isLoading={isLoading}
            goToPage={goToPage}
          />

          <SearchActionGroup />
        </SearchActionsContainer>
      </SearchProvider>
    </SearchMainLayout>
  )
}
