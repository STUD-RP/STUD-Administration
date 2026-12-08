import { classNames } from "../../configuration.ts"
import type {
  SearchFilter,
  SearchFilterCustom,
  SearchFilterDateRange,
  SearchFiltersProps,
} from "./SearchFilters.tsx"
import { SearchFilters } from "./SearchFilters.tsx"
import { SearchInputQuery } from "./SearchInputQuery.tsx"

export interface SearchHeaderProps {
  query?: string | null
  onQueryChange: (query: string | null) => void
  queryPlaceholder?: string

  filters: SearchFilter[]
  dateRangeFilters?: SearchFilterDateRange[]
  customFilters?: SearchFilterCustom[]
  onFiltersReset?: SearchFiltersProps["onReset"]

  inputQueryClassName?: string
}
export const SearchHeader: React.FC<SearchHeaderProps> = (props) => {
  const {
    query,
    onQueryChange,
    queryPlaceholder,
    filters,
    dateRangeFilters,
    customFilters,
    onFiltersReset,
    inputQueryClassName,
  } = props

  return (
    <>
      <SearchInputQuery
        query={query}
        onQueryChange={onQueryChange}
        placeholder={queryPlaceholder}
        className={classNames("w-full max-w-60", inputQueryClassName)}
      />

      <SearchFilters
        filters={filters}
        dateRangeFilters={dateRangeFilters}
        customFilters={customFilters}
        onReset={onFiltersReset}
      />
    </>
  )
}
