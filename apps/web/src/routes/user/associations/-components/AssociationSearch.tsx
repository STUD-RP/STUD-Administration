import type {
  AssociationGroupableField,
  AssociationSearchFilters,
  AssociationSearchQuery,
  AssociationSortableField,
} from "@repo/models/Association"
import type { AuthState } from "@repo/models/AuthUser"
import { useQuery } from "@tanstack/react-query"
import { useMemo } from "react"
import { useTranslations } from "use-intl"
import { apiClientQuery } from "../../../../configuration.ts"
import { useDataWithPagination } from "../../../../DataDisplay/Search/useDataWithPagination.ts"
import { useSearchNavigate } from "../../../../DataDisplay/Search/useSearchNavigate.ts"
import { Header } from "../../../../Layout/HeaderSidebar/Header.tsx"
import { AssociationSearchHeader } from "./AssociationSearchHeader.tsx"
import { AssociationSearchUI } from "./AssociationSearchUI.tsx"

const FILTERS_CLEARED: AssociationSearchFilters = {
  status: null,
  addressCountryISO: null,
  hasBankAccount: null,
}

export interface AssociationSearchProps {
  search: AssociationSearchQuery
  auth: Pick<AuthState, "authorization" | "user">
}

export const AssociationSearch: React.FC<AssociationSearchProps> = (props) => {
  const { search, auth } = props
  const t = useTranslations()

  const { goToPage, onQueryChange, onSortChange, onGroupByChange, setSearch } = useSearchNavigate<
    AssociationSortableField,
    AssociationGroupableField
  >()

  const filters = useMemo((): AssociationSearchFilters => {
    return {
      status: search.status,
      addressCountryISO: search.addressCountryISO,
      hasBankAccount: search.hasBankAccount,
    }
  }, [search.status, search.addressCountryISO, search.hasBankAccount])

  const hasActiveFilters =
    filters.status != null || filters.addressCountryISO != null || filters.hasBankAccount != null

  const associationSearchQuery = useQuery(
    apiClientQuery.association.search.queryOptions({
      input: { headers: { authorization: auth.authorization }, query: search },
    }),
  )
  const { items, paginationInformation } = useDataWithPagination({
    data: associationSearchQuery.data,
    page: search.page,
  })

  return (
    <>
      <Header
        title={t("Association.labelPlural")}
        content={
          <AssociationSearchHeader
            query={search.query}
            onQueryChange={onQueryChange}
            filters={filters}
            onFiltersChange={setSearch}
            authenticatedUser={auth.user}
          />
        }
      />
      <AssociationSearchUI
        items={items}
        authenticatedUser={auth.user}
        paginationInformation={paginationInformation}
        isLoading={associationSearchQuery.isPending}
        isError={associationSearchQuery.isError}
        query={search.query}
        hasActiveFilters={hasActiveFilters}
        onFiltersReset={() => {
          setSearch(FILTERS_CLEARED)
        }}
        sortBy={search.sortBy}
        sortDirection={search.sortDirection}
        onSortChange={onSortChange}
        groupBy={search.groupBy}
        onGroupByChange={onGroupByChange}
        goToPage={goToPage}
      />
    </>
  )
}
