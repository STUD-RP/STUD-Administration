import type { SortDirection } from "@repo/models/Entity"
import { SORT_DIRECTION_DEFAULT } from "@repo/models/Entity"
import { useMemo } from "react"
import type { SearchSort } from "./Search.ts"

export interface UseSearchSortInput<SortableColumnId extends string> {
  sortableColumnIds: readonly SortableColumnId[]
  sortBy: SortableColumnId
  sortDirection: SortDirection

  onSortChange: (sort: { sortBy: SortableColumnId; sortDirection: SortDirection }) => void
}

export const useSearchSort = <SortableColumnId extends string>(
  input: UseSearchSortInput<SortableColumnId>,
): SearchSort => {
  const { sortableColumnIds, sortBy, sortDirection, onSortChange } = input

  return useMemo((): SearchSort => {
    const setSort: SearchSort["setSort"] = (columnId, nextSortDirection) => {
      if (!sortableColumnIds.includes(columnId as SortableColumnId)) {
        return
      }
      onSortChange({ sortBy: columnId as SortableColumnId, sortDirection: nextSortDirection })
    }

    return {
      sortableColumnIds,
      sortBy,
      sortDirection,
      setSort,
      toggleSort: (columnId) => {
        setSort(
          columnId,
          columnId === sortBy ? (sortDirection === "asc" ? "desc" : "asc") : SORT_DIRECTION_DEFAULT,
        )
      },
    }
  }, [sortableColumnIds, sortBy, sortDirection, onSortChange])
}
