import type { SortDirection } from "@repo/models/Entity"
import { ArrowDown, ArrowUp } from "lucide-react"
import { classNames } from "../../configuration.ts"
import { Button } from "../../Design/Button/Button.tsx"
import type { SearchColumnId } from "./Search.ts"
import { useSearch } from "./SearchContext.tsx"

export interface SearchSortIconProps {
  sortDirection: SortDirection
}
export const SearchSortIcon: React.FC<SearchSortIconProps> = (props) => {
  const { sortDirection } = props
  const Icon = sortDirection === "asc" ? ArrowUp : ArrowDown
  return <Icon size={14} className="shrink-0 text-primary" />
}

export interface SearchButtonHeaderSortProps {
  columnId: SearchColumnId
  label: React.ReactNode
  className?: string
  contentClassName?: string
}
export const SearchButtonHeaderSort: React.FC<SearchButtonHeaderSortProps> = (props) => {
  const { columnId, label, className, contentClassName } = props
  const { sort } = useSearch()

  const isSortable = sort.sortableColumnIds.includes(columnId)
  if (!isSortable) {
    return <span className={classNames("font-medium", className)}>{label}</span>
  }

  const isSorted = sort.sortBy === columnId

  return (
    <Button
      variant="ghost"
      type="button"
      className={classNames("flex w-full justify-start gap-1 p-0", className)}
      onClick={() => {
        sort.toggleSort(columnId)
      }}
    >
      <span className={classNames("min-w-0 truncate", contentClassName)}>{label}</span>
      {isSorted ? <SearchSortIcon sortDirection={sort.sortDirection} /> : <></>}
    </Button>
  )
}
