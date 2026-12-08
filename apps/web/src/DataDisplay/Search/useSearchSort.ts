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
    return {
      sortableColumnIds,
      sortBy,
      sortDirection,
      toggleSort: (columnId) => {
        if (!sortableColumnIds.includes(columnId as SortableColumnId)) {
          return
        }
        onSortChange({
          sortBy: columnId as SortableColumnId,
          sortDirection:
            columnId === sortBy
              ? sortDirection === "asc"
                ? "desc"
                : "asc"
              : SORT_DIRECTION_DEFAULT,
        })
      },
    }
  }, [sortableColumnIds, sortBy, sortDirection, onSortChange])
}
