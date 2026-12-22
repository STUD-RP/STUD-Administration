import { arrayMove } from "@dnd-kit/sortable"
import type { SortDirection } from "@repo/models/Entity"
import { getCalendarDayFromDate } from "@repo/utils/date"
import type {
  Column,
  ColumnDef,
  ColumnOrderState,
  Row as TableRow,
  RowData,
} from "@tanstack/react-table"
import type { SearchTableFeatures } from "./SearchContext.tsx"

export type SearchColumnId = Column<SearchTableFeatures, RowData>["id"]
export type SearchRowId = TableRow<SearchTableFeatures, RowData>["id"]

export type SearchColumn<Item extends RowData> = ColumnDef<SearchTableFeatures, Item> & {
  headerLabel?: string
  enableGrouping?: boolean
  enableAutoWidth?: boolean
}

export const getSearchColumnCanGroup = (columnDefinition: unknown): boolean => {
  return (columnDefinition as { enableGrouping?: boolean }).enableGrouping ?? true
}

export const getSearchColumnCanAutoWidth = (columnDefinition: unknown): boolean => {
  return (columnDefinition as { enableAutoWidth?: boolean }).enableAutoWidth ?? true
}

export const getSearchColumnLabel = (input: {
  headerLabel: unknown
  header: unknown
  columnId: SearchColumnId
}): string => {
  const { headerLabel, header, columnId } = input
  if (typeof headerLabel === "string") {
    return headerLabel
  }
  if (typeof header === "string") {
    return header
  }
  return columnId
}

export interface SearchSort {
  /**
   * Column ids the API can sort on. Columns outside this list render without a sort control.
   */
  sortableColumnIds: readonly SearchColumnId[]
  sortBy: SearchColumnId
  sortDirection: SortDirection

  /**
   * Sorts by the column, toggling the direction when it is already the sorted one.
   */
  toggleSort: (columnId: SearchColumnId) => void

  setSort: (columnId: SearchColumnId, sortDirection: SortDirection) => void
}

export type SearchGroupBy = SearchColumnId | null

export interface SearchGrouping {
  groupableColumnIds: readonly SearchColumnId[]
  groupBy: SearchGroupBy

  setGroupBy: (groupBy: SearchGroupBy) => void
}

export type SearchGroupValue = string | number | boolean | Date | null

export const getSearchGroupValue = (cellValue: unknown): SearchGroupValue => {
  if (
    typeof cellValue === "string" ||
    typeof cellValue === "number" ||
    typeof cellValue === "boolean"
  ) {
    return cellValue
  }
  if (cellValue instanceof Date && !Number.isNaN(cellValue.getTime())) {
    return cellValue
  }
  return null
}

/**
 * Dates group by the calendar day they fall on in the viewer's time zone, whatever their time.
 */
export const getSearchGroupKey = (groupValue: SearchGroupValue, timeZone: string): string => {
  if (groupValue == null) {
    return "empty"
  }
  if (groupValue instanceof Date) {
    return `date:${getCalendarDayFromDate({ date: groupValue, timezone: timeZone })}`
  }
  return `${typeof groupValue}:${String(groupValue)}`
}

export interface SearchGroup<Row, Cell> {
  key: string
  value: SearchGroupValue
  cell: Cell | null
  rows: Row[]
}

export const getSearchGroups = <Row, Cell>(input: {
  rows: Row[]
  timeZone: string
  getGroupValue: (row: Row) => unknown
  getGroupCell: (row: Row) => Cell | null
}): Array<SearchGroup<Row, Cell>> => {
  const { rows, timeZone, getGroupValue, getGroupCell } = input

  const groups: Array<SearchGroup<Row, Cell>> = []
  const groupsByKey = new Map<string, SearchGroup<Row, Cell>>()

  for (const row of rows) {
    const value = getSearchGroupValue(getGroupValue(row))
    const key = getSearchGroupKey(value, timeZone)
    const existingGroup = groupsByKey.get(key)
    if (existingGroup != null) {
      existingGroup.rows.push(row)
      continue
    }
    const group: SearchGroup<Row, Cell> = { key, value, cell: getGroupCell(row), rows: [row] }
    groupsByKey.set(key, group)
    groups.push(group)
  }

  return groups
}

export const getSearchColumnIds = <Item extends RowData>(
  columns: Array<SearchColumn<Item>>,
): SearchColumnId[] => {
  return columns.map((column) => {
    const columnId = column.id ?? ("accessorKey" in column ? String(column.accessorKey) : null)
    if (columnId == null) {
      throw new Error('A search column requires an "id" or an "accessorKey".')
    }
    return columnId
  })
}

export const getSearchColumnOrderMoved = (input: {
  columnOrder: ColumnOrderState
  columnId: SearchColumnId
  targetColumnId: SearchColumnId
}): ColumnOrderState => {
  const { columnOrder, columnId, targetColumnId } = input
  const columnIndex = columnOrder.indexOf(columnId)
  const targetColumnIndex = columnOrder.indexOf(targetColumnId)
  if (columnIndex === -1 || targetColumnIndex === -1 || columnIndex === targetColumnIndex) {
    return columnOrder
  }
  return arrayMove(columnOrder, columnIndex, targetColumnIndex)
}

export const getSearchColumnSizeStyle = (
  columnSize: number | undefined,
): React.CSSProperties | undefined => {
  if (columnSize == null) {
    return undefined
  }
  return { width: columnSize, minWidth: columnSize, maxWidth: columnSize }
}

export const SEARCH_COLUMN_RESIZE_KEYBOARD_STEP_PIXELS = 10

/** Truncating a cell of a column this narrow saves no useful space. */
export const SEARCH_COLUMN_TRUNCATED_WIDTH_MIN_PIXELS = 160

export const getSearchColumnAutoWidth = (input: {
  headerWidth: number
  cellWidths: number[]
}): number | undefined => {
  const { headerWidth, cellWidths } = input

  const sortedCellWidths = cellWidths.toSorted((width1, width2) => {
    return width1 - width2
  })
  const percentileCellWidth = sortedCellWidths[Math.ceil(sortedCellWidths.length * 0.9) - 1]
  const widestCellWidth = sortedCellWidths.at(-1)
  if (percentileCellWidth == null || widestCellWidth == null) {
    return undefined
  }

  const isColumnNarrow = widestCellWidth <= SEARCH_COLUMN_TRUNCATED_WIDTH_MIN_PIXELS
  const isWidestCellSlightlyWider = widestCellWidth <= percentileCellWidth * 1.25
  if (isColumnNarrow || isWidestCellSlightlyWider) {
    return undefined
  }

  const autoWidth = Math.max(percentileCellWidth, headerWidth)
  if (autoWidth >= widestCellWidth) {
    return undefined
  }
  return Math.ceil(autoWidth)
}

export const SEARCH_CELL_OVERFLOW_TRUNCATE = "truncate" as const
export const SEARCH_CELL_OVERFLOW_WRAP = "wrap" as const

export const SEARCH_CELL_OVERFLOWS = [
  SEARCH_CELL_OVERFLOW_TRUNCATE,
  SEARCH_CELL_OVERFLOW_WRAP,
] as const

export type SearchCellOverflow = (typeof SEARCH_CELL_OVERFLOWS)[number]

export const SEARCH_CELL_OVERFLOW_DEFAULT: SearchCellOverflow = SEARCH_CELL_OVERFLOW_TRUNCATE
