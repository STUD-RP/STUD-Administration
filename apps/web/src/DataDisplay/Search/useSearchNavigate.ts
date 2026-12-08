import type { PaginationInformation, SortDirection } from "@repo/models/Entity"
import { useNavigate } from "@tanstack/react-router"
import { useCallback, useMemo } from "react"

export interface UseSearchNavigateOutput<
  SortableColumnId extends string,
  GroupableColumnId extends string = SortableColumnId,
> {
  goToPage: (page: PaginationInformation["page"]) => void
  onQueryChange: (query: string | null) => void
  onSortChange: (sort: { sortBy: SortableColumnId; sortDirection: SortDirection }) => void
  onGroupByChange: (groupBy: GroupableColumnId | null) => void

  setSearch: (search: Record<string, unknown>) => void
}

export const useSearchNavigate = <
  SortableColumnId extends string,
  GroupableColumnId extends string = SortableColumnId,
>(): UseSearchNavigateOutput<SortableColumnId, GroupableColumnId> => {
  const navigate = useNavigate()

  const setSearch = useCallback(
    (search: Record<string, unknown>): void => {
      void navigate({
        to: ".",
        search: (previous) => {
          return { ...previous, ...search, page: 1 }
        },
      })
    },
    [navigate],
  )

  return useMemo((): UseSearchNavigateOutput<SortableColumnId, GroupableColumnId> => {
    return {
      setSearch,
      goToPage: (page) => {
        void navigate({
          to: ".",
          search: (previous) => {
            return { ...previous, page }
          },
        })
      },
      onQueryChange: (query) => {
        setSearch({ query })
      },
      onSortChange: (sort) => {
        setSearch(sort)
      },
      onGroupByChange: (groupBy) => {
        setSearch({ groupBy })
      },
    }
  }, [navigate, setSearch])
}
