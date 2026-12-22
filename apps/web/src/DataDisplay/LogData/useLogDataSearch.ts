import type { AuthState } from "@repo/models/AuthUser"
import type { CalendarDayRange } from "@repo/models/Entity"
import type {
  LogDataFilterValues,
  LogDataScope,
  LogDataSearchFilters,
  LogDataSearchQuery,
  LogDataSortableField,
} from "@repo/models/LogData"
import { useQuery } from "@tanstack/react-query"
import { useCallback, useMemo } from "react"
import { apiClientQuery } from "../../configuration.ts"
import { useDataWithPagination } from "../Search/useDataWithPagination.ts"
import { useSearchNavigate } from "../Search/useSearchNavigate.ts"
import type { LogDataSearchUIProps } from "./LogDataSearchUI.tsx"

const FILTER_VALUES_EMPTY: LogDataFilterValues = { tables: [], fields: [], modifiedBy: [] }

const FILTERS_CLEARED: LogDataSearchFilters &
  Pick<LogDataSearchQuery, "modifiedAtFrom" | "modifiedAtTo"> = {
  table: null,
  action: null,
  field: null,
  modifiedBy: null,
  modifiedAtFrom: null,
  modifiedAtTo: null,
}

export interface UseLogDataSearchInput {
  /** `null` spans every entity the user manages. */
  scope: LogDataScope | null
  search: LogDataSearchQuery
  auth: Pick<AuthState, "authorization">
  isEnabled: boolean
}

export const useLogDataSearch = (input: UseLogDataSearchInput): LogDataSearchUIProps => {
  const { scope, search, auth, isEnabled } = input

  const { goToPage, onQueryChange, onSortChange, onGroupByChange, setSearch } =
    useSearchNavigate<LogDataSortableField>()

  const filters = useMemo((): LogDataSearchFilters => {
    return {
      table: search.table,
      action: search.action,
      field: search.field,
      modifiedBy: search.modifiedBy,
    }
  }, [search.table, search.action, search.field, search.modifiedBy])

  const modifiedAtRange = useMemo((): CalendarDayRange => {
    return [search.modifiedAtFrom, search.modifiedAtTo]
  }, [search.modifiedAtFrom, search.modifiedAtTo])

  const onModifiedAtRangeChange = useCallback(
    (nextModifiedAtRange: CalendarDayRange): void => {
      const [modifiedAtFrom, modifiedAtTo] = nextModifiedAtRange
      setSearch({ modifiedAtFrom, modifiedAtTo })
    },
    [setSearch],
  )

  const hasActiveFilters =
    search.table != null ||
    search.action != null ||
    search.field != null ||
    search.modifiedBy != null ||
    search.modifiedAtFrom != null ||
    search.modifiedAtTo != null

  const headers = { authorization: auth.authorization }

  const logDataSearchQuery = useQuery(
    apiClientQuery.logData.search.queryOptions({
      input: { headers, query: { ...search, ...scope } },
      enabled: isEnabled,
    }),
  )
  const { items, paginationInformation } = useDataWithPagination({
    data: logDataSearchQuery.data,
    page: search.page,
  })

  const logDataFilterValuesQuery = useQuery(
    apiClientQuery.logData.getFilterValues.queryOptions({
      input: { headers, query: { ...scope } },
      enabled: isEnabled,
    }),
  )

  return {
    entityTable: scope?.entityTable ?? null,
    items,
    paginationInformation,
    isLoading: logDataSearchQuery.isPending,
    isError: logDataSearchQuery.isError,
    query: search.query,
    onQueryChange,
    filters,
    onFiltersChange: setSearch,
    filterValues: logDataFilterValuesQuery.data ?? FILTER_VALUES_EMPTY,
    modifiedAtRange,
    onModifiedAtRangeChange,
    hasActiveFilters,
    onFiltersReset: () => {
      setSearch(FILTERS_CLEARED)
    },
    sortBy: search.sortBy,
    sortDirection: search.sortDirection,
    onSortChange,
    groupBy: search.groupBy,
    onGroupByChange,
    goToPage,
  }
}
