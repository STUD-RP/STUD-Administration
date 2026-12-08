import { useMemo } from "react"
import type { SearchGroupBy, SearchGrouping } from "./Search.ts"

export interface UseSearchGroupingInput<GroupableColumnId extends string> {
  groupableColumnIds: readonly GroupableColumnId[]
  groupBy: GroupableColumnId | null

  onGroupByChange: (groupBy: GroupableColumnId | null) => void
}

export const useSearchGrouping = <GroupableColumnId extends string>(
  input: UseSearchGroupingInput<GroupableColumnId>,
): SearchGrouping => {
  const { groupableColumnIds, groupBy, onGroupByChange } = input

  return useMemo((): SearchGrouping => {
    return {
      groupableColumnIds,
      groupBy,
      setGroupBy: (nextGroupBy: SearchGroupBy) => {
        if (nextGroupBy == null) {
          onGroupByChange(null)
          return
        }
        if (!groupableColumnIds.includes(nextGroupBy as GroupableColumnId)) {
          return
        }
        onGroupByChange(nextGroupBy as GroupableColumnId)
      },
    }
  }, [groupableColumnIds, groupBy, onGroupByChange])
}
