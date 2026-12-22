import type { AssociationSummary } from "@repo/models/Association"
import type { AuthState } from "@repo/models/AuthUser"
import type {
  TicketGroupableField,
  TicketSearchFilters,
  TicketSearchQuery,
  TicketSortableField,
} from "@repo/models/Ticket"
import { useQuery } from "@tanstack/react-query"
import { useMemo } from "react"
import { useTranslations } from "use-intl"
import { apiClientQuery } from "../../../../configuration.ts"
import { useDataWithPagination } from "../../../../DataDisplay/Search/useDataWithPagination.ts"
import { useSearchNavigate } from "../../../../DataDisplay/Search/useSearchNavigate.ts"
import { useSearchableCombobox } from "../../../../Design/Combobox/useSearchableCombobox.ts"
import { Header } from "../../../../Layout/HeaderSidebar/Header.tsx"
import { TICKET_FILTERS_CLEARED, TicketSearchHeader } from "./TicketSearchHeader.tsx"
import { TicketSearchUI } from "./TicketSearchUI.tsx"

const ASSOCIATION_IDS_EMPTY: Array<AssociationSummary["id"]> = []

const getAssociationId = (association: AssociationSummary): AssociationSummary["id"] => {
  return association.id
}

export interface TicketSearchProps {
  search: TicketSearchQuery
  auth: Pick<AuthState, "authorization">
}

export const TicketSearch: React.FC<TicketSearchProps> = (props) => {
  const { search, auth } = props
  const t = useTranslations()

  const { goToPage, onQueryChange, onSortChange, onGroupByChange, setSearch } = useSearchNavigate<
    TicketSortableField,
    TicketGroupableField
  >()

  const { status, category, priority, associationIds } = search
  const filters = useMemo((): TicketSearchFilters => {
    return { status, category, priority, associationIds }
  }, [status, category, priority, associationIds])
  const hasActiveFilters = Object.values(filters).some((filterValues) => {
    return filterValues != null
  })

  const headers = { authorization: auth.authorization }

  const ticketSearchQuery = useQuery(
    apiClientQuery.ticket.search.queryOptions({ input: { headers, query: search } }),
  )
  const { items, paginationInformation } = useDataWithPagination({
    data: ticketSearchQuery.data,
    page: search.page,
  })

  const associationFilter = useSearchableCombobox({
    queryKey: apiClientQuery.ticket.getFilterValues.queryKey({ input: { headers, query: {} } }),
    queryPage: async ({ searchValue, page, signal }) => {
      return await apiClientQuery.ticket.getFilterValues.call(
        { headers, query: { query: searchValue, page } },
        { signal },
      )
    },
    querySelectedItems: async ({ values, signal }) => {
      const selectedAssociations = await apiClientQuery.ticket.getFilterValues.call(
        { headers, query: { values } },
        { signal },
      )
      return selectedAssociations.items
    },
    getItemValue: getAssociationId,
    selectedValues: associationIds ?? ASSOCIATION_IDS_EMPTY,
    isEnabled: true,
  })

  return (
    <>
      <Header
        title={t("Ticket.labelPlural")}
        content={
          <TicketSearchHeader
            query={search.query}
            onQueryChange={onQueryChange}
            filters={filters}
            onFiltersChange={setSearch}
            associationFilter={associationFilter}
          />
        }
      />
      <TicketSearchUI
        items={items}
        paginationInformation={paginationInformation}
        isLoading={ticketSearchQuery.isPending}
        isError={ticketSearchQuery.isError}
        query={search.query}
        hasActiveFilters={hasActiveFilters}
        onFiltersReset={() => {
          setSearch(TICKET_FILTERS_CLEARED)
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
