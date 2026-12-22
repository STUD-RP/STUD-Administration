import { calculateRowNumberFromIndex } from "@repo/models/Entity"
import { getTimeZone } from "@repo/utils/date"
import type { Cell, Row, RowData } from "@tanstack/react-table"
import { useState } from "react"
import { useTimeZone, useTranslations } from "use-intl"
import { DateDisplay } from "../DateDisplay/DateDisplay.tsx"
import { getSearchGroups } from "./Search.ts"
import type { SearchGroup, SearchRowId } from "./Search.ts"
import type { SearchTableFeatures, useSearchTable } from "./SearchContext.tsx"
import { useSearch } from "./SearchContext.tsx"
import { SearchFlexRender } from "./SearchFlexRender.tsx"

const SKELETON_ITEMS_COUNT_MAX = 10

export type SearchTableInstance<Item extends RowData> = ReturnType<typeof useSearchTable<Item>>

export type SearchItemsRow<Item extends RowData> = Row<SearchTableFeatures, Item>

export type SearchGroupByElement<Item extends RowData> = React.ElementType<{
  cell: Cell<SearchTableFeatures, Item>
}>

export interface SearchItemsGroup<Item extends RowData> {
  key: string
  label: React.ReactNode
  rows: Array<SearchItemsRow<Item>>
  selectableRowIds: SearchRowId[]
  selectedRowsCount: number
  areAllRowsSelected: boolean
  isCollapsed: boolean
}

export interface UseSearchItemsInput<Item extends RowData> {
  table: SearchTableInstance<Item>
  groupByElement?: SearchGroupByElement<Item>
}

export interface UseSearchItemsOutput<Item extends RowData> {
  rows: Array<SearchItemsRow<Item>>
  isSelectable: boolean
  groups: Array<SearchItemsGroup<Item>>
  getRowNumber: (row: SearchItemsRow<Item>) => number
  selectableRowIds: SearchRowId[]
  areAllRowsSelected: boolean
  toggleRowsSelected: (rowIds: SearchRowId[], isSelected: boolean) => void
  areAllGroupsCollapsed: boolean
  toggleGroupCollapsed: (groupKey: string) => void
  toggleAllGroupsCollapsed: () => void
  skeletonItemsCount: number
}

export const useSearchItems = <Item extends RowData>(
  input: UseSearchItemsInput<Item>,
): UseSearchItemsOutput<Item> => {
  const { table, groupByElement: GroupByElement } = input
  const t = useTranslations()
  const timeZone = useTimeZone() ?? getTimeZone()
  const { grouping, paginationInformation, rowSelection, setRowSelection } = useSearch()
  const [collapsedGroupKeys, setCollapsedGroupKeys] = useState<ReadonlySet<string>>(new Set())

  const [lastGroupBy, setLastGroupBy] = useState(grouping.groupBy)
  if (grouping.groupBy !== lastGroupBy) {
    setLastGroupBy(grouping.groupBy)
    setCollapsedGroupKeys(new Set())
  }

  const isSelectable = table.options.getRowId != null
  const groupByColumnId = grouping.groupBy
  const rows = table.getRowModel().rows

  const getIsRowSelected = (rowId: SearchRowId): boolean => {
    return rowSelection[rowId] ?? false
  }

  const getSelectableRowIds = (candidateRows: Array<SearchItemsRow<Item>>): SearchRowId[] => {
    return candidateRows
      .filter((row) => {
        return row.getCanSelect()
      })
      .map((row) => {
        return row.id
      })
  }

  const getGroupLabel = (
    group: SearchGroup<SearchItemsRow<Item>, Cell<SearchTableFeatures, Item>>,
  ): React.ReactNode => {
    if (group.value == null || group.cell == null) {
      return t("data.selectEmpty")
    }
    if (group.value instanceof Date) {
      return <DateDisplay value={group.value} variant="dateShortMonth" weekday="long" />
    }
    if (GroupByElement == null) {
      return <SearchFlexRender cell={group.cell} />
    }
    return <GroupByElement cell={group.cell} />
  }

  const getGroups = (): Array<SearchItemsGroup<Item>> => {
    if (groupByColumnId == null) {
      return []
    }
    return getSearchGroups<SearchItemsRow<Item>, Cell<SearchTableFeatures, Item>>({
      rows,
      timeZone,
      getGroupValue: (row) => {
        return row.getValue(groupByColumnId)
      },
      getGroupCell: (row) => {
        return (
          row.getAllCells().find((cell) => {
            return cell.column.id === groupByColumnId
          }) ?? null
        )
      },
    }).map((group) => {
      const groupSelectableRowIds = getSelectableRowIds(group.rows)
      const groupSelectedRowsCount = groupSelectableRowIds.filter((rowId) => {
        return getIsRowSelected(rowId)
      }).length
      return {
        key: group.key,
        label: getGroupLabel(group),
        rows: group.rows,
        selectableRowIds: groupSelectableRowIds,
        selectedRowsCount: groupSelectedRowsCount,
        areAllRowsSelected:
          groupSelectableRowIds.length > 0 &&
          groupSelectedRowsCount === groupSelectableRowIds.length,
        isCollapsed: collapsedGroupKeys.has(group.key),
      }
    })
  }
  const groups = getGroups()

  const getRowNumber = (row: SearchItemsRow<Item>): number => {
    return calculateRowNumberFromIndex({
      index: row.index,
      page: paginationInformation.page,
      itemsPerPage: paginationInformation.itemsPerPage,
    })
  }

  const selectableRowIds = getSelectableRowIds(rows)
  const areAllRowsSelected =
    selectableRowIds.length > 0 &&
    selectableRowIds.every((rowId) => {
      return getIsRowSelected(rowId)
    })

  const toggleRowsSelected = (rowIds: SearchRowId[], isSelected: boolean): void => {
    setRowSelection((previousRowSelection) => {
      const nextRowSelection = { ...previousRowSelection }
      for (const rowId of rowIds) {
        if (isSelected) {
          nextRowSelection[rowId] = true
        } else {
          delete nextRowSelection[rowId]
        }
      }
      return nextRowSelection
    })
  }

  const areAllGroupsCollapsed =
    groups.length > 0 &&
    groups.every((group) => {
      return group.isCollapsed
    })

  const toggleGroupCollapsed = (groupKey: string): void => {
    setCollapsedGroupKeys((previousCollapsedGroupKeys) => {
      const nextCollapsedGroupKeys = new Set(previousCollapsedGroupKeys)
      if (!nextCollapsedGroupKeys.delete(groupKey)) {
        nextCollapsedGroupKeys.add(groupKey)
      }
      return nextCollapsedGroupKeys
    })
  }

  const toggleAllGroupsCollapsed = (): void => {
    if (areAllGroupsCollapsed) {
      setCollapsedGroupKeys(new Set())
      return
    }
    setCollapsedGroupKeys(
      new Set(
        groups.map((group) => {
          return group.key
        }),
      ),
    )
  }

  return {
    rows,
    isSelectable,
    groups,
    getRowNumber,
    selectableRowIds,
    areAllRowsSelected,
    toggleRowsSelected,
    areAllGroupsCollapsed,
    toggleGroupCollapsed,
    toggleAllGroupsCollapsed,
    skeletonItemsCount: Math.min(paginationInformation.itemsPerPage, SKELETON_ITEMS_COUNT_MAX),
  }
}
