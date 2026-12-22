import type { DragEndEvent } from "@dnd-kit/core"
import {
  closestCenter,
  DndContext,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core"
import { restrictToHorizontalAxis } from "@dnd-kit/modifiers"
import { horizontalListSortingStrategy, SortableContext, useSortable } from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { clamp } from "@repo/utils/math"
import type { Cell, ColumnSizingState, Header, Row, RowData } from "@tanstack/react-table"
import { ChevronDown, ChevronRight } from "lucide-react"
import { Fragment, memo, useId, useLayoutEffect, useRef, useState } from "react"
import { useFormatter, useTranslations } from "use-intl"
import { classNames } from "../../configuration.ts"
import { BadgeHeadingContext } from "../../Design/Badge/Badge.tsx"
import { Button } from "../../Design/Button/Button.tsx"
import { DataEmpty } from "../../Design/DataEmpty/DataEmpty.tsx"
import { DataError } from "../../Design/DataError/DataError.tsx"
import { FormCheckbox } from "../../Design/Form/FormCheckbox.tsx"
import { Skeleton } from "../../Design/Skeleton/Skeleton.tsx"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../Design/Table/Table.tsx"
import { TooltipHelper } from "../../Design/Tooltip/Tooltip.tsx"
import { useBoolean } from "../../Hook/useBoolean.ts"
import {
  getSearchColumnCanAutoWidth,
  getSearchColumnLabel,
  getSearchColumnOrderMoved,
  getSearchColumnSizeStyle,
  SEARCH_CELL_OVERFLOW_WRAP,
  SEARCH_COLUMN_RESIZE_KEYBOARD_STEP_PIXELS,
} from "./Search.ts"
import type {
  SearchCellOverflow,
  SearchColumn,
  SearchColumnId,
  SearchGroupBy,
  SearchRowId,
} from "./Search.ts"
import { SearchButtonGroupsCollapse } from "./SearchButtonGroupsCollapse.tsx"
import { SearchColumnMenu } from "./SearchColumnMenu.tsx"
import { SearchColumnsPopover } from "./SearchColumnsPopover.tsx"
import type { SearchTableFeatures } from "./SearchContext.tsx"
import { useSearch, useSearchTable } from "./SearchContext.tsx"
import { SearchFlexRender } from "./SearchFlexRender.tsx"
import { SearchSortIcon } from "./SearchSortIcon.tsx"
import { useSearchColumnAutoWidths } from "./useSearchColumnAutoWidths.ts"
import { useSearchItems } from "./useSearchItems.tsx"
import type {
  SearchGroupByElement,
  SearchTableInstance,
  UseSearchItemsOutput,
} from "./useSearchItems.tsx"

class SearchColumnPointerSensor extends PointerSensor {
  public static override activators: typeof PointerSensor.activators = [
    {
      eventName: "onPointerDown",
      handler: (event) => {
        const { isPrimary, button, pointerType } = event.nativeEvent
        return isPrimary && button === 0 && pointerType !== "touch"
      },
    },
  ]
}

interface SearchTableHeadProps<Item extends RowData> {
  table: SearchTableInstance<Item>
  header: Header<SearchTableFeatures, Item>
  headerColumnIds: SearchColumnId[]
  columnWidth: number | undefined
}

const SearchTableHead = <Item extends RowData>(
  props: SearchTableHeadProps<Item>,
): React.ReactNode => {
  const { table, header, headerColumnIds, columnWidth } = props
  const t = useTranslations()
  const { sort, preferences, setColumnSizing } = useSearch()
  const tableHeadReference = useRef<HTMLTableCellElement>(null)
  const columnLabelId = useId()
  const [measuredWidth, setMeasuredWidth] = useState<number | null>(null)
  const columnMenu = useBoolean()

  const columnId = header.column.id
  const { listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: columnId })
  const columnSize = preferences.columnSizing[columnId]
  const isSorted = sort.sortBy === columnId
  const isWrapping = preferences.cellOverflow === SEARCH_CELL_OVERFLOW_WRAP

  const columnLabel = getSearchColumnLabel({
    headerLabel: (header.column.columnDef as { headerLabel?: unknown }).headerLabel,
    header: header.column.columnDef.header,
    columnId,
  })
  const columnSizeMinimum = header.column.columnDef.minSize ?? 0
  const columnSizeMaximum = header.column.columnDef.maxSize ?? Number.MAX_SAFE_INTEGER

  const measureWidth = (): void => {
    if (columnWidth == null && tableHeadReference.current != null) {
      setMeasuredWidth(tableHeadReference.current.getBoundingClientRect().width)
    }
  }

  useLayoutEffect(measureWidth, [columnWidth])

  const resetColumnSize = (): void => {
    setColumnSizing((previousColumnSizing) => {
      return Object.fromEntries(
        Object.entries(previousColumnSizing).filter(([sizedColumnId]) => {
          return sizedColumnId !== columnId
        }),
      )
    })
  }

  const resizeColumnBy = (deltaPixels: number): void => {
    const startWidth = columnWidth ?? tableHeadReference.current?.getBoundingClientRect().width
    if (startWidth == null) {
      return
    }
    const nextColumnSize = clamp({
      value: startWidth + deltaPixels,
      minimum: columnSizeMinimum,
      maximum: columnSizeMaximum,
    })
    setColumnSizing((previousColumnSizing) => {
      return { ...previousColumnSizing, [columnId]: nextColumnSize }
    })
  }

  const handleResizeKeyDown = (event: React.KeyboardEvent): void => {
    if (event.key === "ArrowLeft") {
      resizeColumnBy(-SEARCH_COLUMN_RESIZE_KEYBOARD_STEP_PIXELS)
    } else if (event.key === "ArrowRight") {
      resizeColumnBy(SEARCH_COLUMN_RESIZE_KEYBOARD_STEP_PIXELS)
    } else if (event.key === "Enter") {
      resetColumnSize()
    } else {
      return
    }
    event.preventDefault()
  }

  const currentWidth = columnWidth ?? measuredWidth

  const handleResizeStart = (event: React.MouseEvent | React.TouchEvent): void => {
    const resizeHandler = header.getResizeHandler()
    if (columnSize == null && tableHeadReference.current != null) {
      const renderedWidth = tableHeadReference.current.getBoundingClientRect().width
      setColumnSizing((previousColumnSizing) => {
        return { ...previousColumnSizing, [columnId]: renderedWidth }
      })
      requestAnimationFrame(() => {
        resizeHandler(event)
      })
      return
    }
    resizeHandler(event)
  }

  return (
    <TableHead
      ref={(element) => {
        tableHeadReference.current = element
        setNodeRef(element)
      }}
      style={{
        ...getSearchColumnSizeStyle(columnWidth),
        transform: CSS.Translate.toString(transform),
        transition,
      }}
      aria-sort={isSorted ? (sort.sortDirection === "asc" ? "ascending" : "descending") : undefined}
      aria-labelledby={columnLabelId}
      onContextMenu={(event) => {
        event.preventDefault()
        columnMenu.setTrue()
      }}
      className={classNames("group group/head hover:bg-background-tint", {
        "bg-background-tint": columnMenu.value,
        "z-20 opacity-80 shadow-md": isDragging,
        "wrap-break-word whitespace-normal": isWrapping,
        "whitespace-nowrap": !isWrapping && columnWidth == null,
        truncate: !isWrapping && columnWidth != null,
      })}
    >
      <div id={columnLabelId} data-search-column-id={columnId}>
        <SearchColumnMenu
          table={table}
          column={header.column}
          headerColumnIds={headerColumnIds}
          isOpen={columnMenu.value}
          onOpenChange={columnMenu.setValue}
        >
          <Button
            {...listeners}
            variant="ghost"
            type="button"
            className="static flex w-full justify-start gap-1 p-0 text-left before:absolute before:inset-0 hover:bg-transparent"
          >
            <span className={classNames("min-w-0", { truncate: !isWrapping })}>
              <SearchFlexRender header={header} />
            </span>
            {isSorted ? <SearchSortIcon sortDirection={sort.sortDirection} /> : <></>}
          </Button>
        </SearchColumnMenu>
      </div>

      <span
        aria-hidden="true"
        className={classNames(
          "pointer-events-none absolute top-1/2 right-2 flex -translate-y-1/2 rounded bg-inherit px-0.5 text-content-secondary opacity-0 transition-opacity group-focus-within/head:opacity-100 group-hover/head:opacity-100 pointer-coarse:opacity-100",
          { "opacity-100": columnMenu.value },
        )}
      >
        <ChevronDown
          size={16}
          className={classNames("transition-transform duration-200", {
            "rotate-180": columnMenu.value,
          })}
        />
      </span>

      {header.column.getCanResize() ? (
        <div
          role="separator"
          tabIndex={0}
          aria-orientation="vertical"
          aria-label={t("data.columns.resizeColumn", { column: columnLabel })}
          aria-valuenow={currentWidth == null ? undefined : Math.round(currentWidth)}
          aria-valuemin={columnSizeMinimum}
          aria-valuemax={columnSizeMaximum}
          onMouseDown={handleResizeStart}
          onTouchStart={handleResizeStart}
          onDoubleClick={resetColumnSize}
          onFocus={measureWidth}
          onKeyDown={handleResizeKeyDown}
          className={classNames(
            "absolute top-0 right-0 h-full w-1 cursor-col-resize touch-none bg-border-default opacity-0 transition-opacity select-none group-hover:opacity-100 hover:bg-primary focus-visible:bg-primary focus-visible:opacity-100 focus-visible:outline-hidden",
            { "opacity-100": header.column.getIsResizing() },
          )}
        />
      ) : (
        <></>
      )}
    </TableHead>
  )
}

export type { SearchGroupByElement } from "./useSearchItems.tsx"

export interface SearchTableProps<Item extends RowData> {
  items: Item[]
  columns: Array<SearchColumn<Item>>

  getRowId?: (item: Item) => string
  getRowCanSelect?: (item: Item) => boolean
  getRowSelectionTooltip?: (item: Item) => string | null

  groupByElement?: SearchGroupByElement<Item>

  /**
   * Shown in place of the default empty state, for a search able to tell "nothing here yet" apart from "nothing matches the current filters".
   */
  emptyState?: React.ReactNode
}

export const SearchTable = <Item extends RowData>(
  props: SearchTableProps<Item>,
): React.ReactNode => {
  const {
    items,
    columns,
    getRowId,
    getRowCanSelect,
    getRowSelectionTooltip,
    groupByElement,
    emptyState,
  } = props

  const table = useSearchTable({ items, columns, getRowId, getRowCanSelect })
  const searchItems = useSearchItems({ table, groupByElement })

  return (
    <SearchTableContent
      table={table}
      searchItems={searchItems}
      getRowSelectionTooltip={getRowSelectionTooltip}
      emptyState={emptyState}
    />
  )
}

export interface SearchTableContentProps<Item extends RowData> {
  table: SearchTableInstance<Item>
  searchItems: UseSearchItemsOutput<Item>
  getRowSelectionTooltip?: (item: Item) => string | null
  emptyState?: React.ReactNode
}

export const SearchTableContent = <Item extends RowData>(
  props: SearchTableContentProps<Item>,
): React.ReactNode => {
  const { table, searchItems, getRowSelectionTooltip, emptyState } = props
  const {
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
    skeletonItemsCount,
  } = searchItems
  const t = useTranslations()
  const format = useFormatter()
  const { preferences, setColumnOrder, grouping, isLoading, isError, rowSelection, canSelectRows } =
    useSearch()

  const visibleColumnsCount = table.getVisibleFlatColumns().length
  const groupByColumnId = grouping.groupBy

  const headerColumnsCount = visibleColumnsCount - (groupByColumnId == null ? 0 : 1)

  /**
   * Leading columns rendered before the data ones: the column holding the columns popover and the row numbers + the selection checkbox when the search supports it.
   */
  const leadingColumnsCount = isSelectable ? 2 : 1
  const totalColumnsCount = headerColumnsCount + leadingColumnsCount

  const columnDragSensors = useSensors(
    useSensor(SearchColumnPointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 5 } }),
  )

  const handleColumnDragEnd = (event: DragEndEvent): void => {
    const { active, over } = event
    if (over == null) {
      return
    }
    setColumnOrder((previousColumnOrder) => {
      return getSearchColumnOrderMoved({
        columnOrder: previousColumnOrder,
        columnId: String(active.id),
        targetColumnId: String(over.id),
      })
    })
  }

  const tableReference = useRef<HTMLTableElement>(null)
  const columnAutoWidths = useSearchColumnAutoWidths(tableReference)
  const columnWidths: ColumnSizingState = { ...columnAutoWidths, ...preferences.columnSizing }

  const message = isLoading ? null : isError ? (
    <DataError small />
  ) : rows.length <= 0 ? (
    (emptyState ?? <DataEmpty small />)
  ) : null

  return (
    <div className="min-h-0 flex-1 overflow-auto rounded-md border border-border-default bg-white">
      <DndContext
        sensors={columnDragSensors}
        collisionDetection={closestCenter}
        modifiers={[restrictToHorizontalAxis]}
        onDragEnd={handleColumnDragEnd}
      >
        <Table ref={tableReference} className="min-w-max">
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => {
              const headers = headerGroup.headers.filter((header) => {
                return header.column.id !== groupByColumnId
              })
              const headerColumnIds = headers.map((header) => {
                return header.column.id
              })
              return (
                <TableRow key={headerGroup.id}>
                  <TableHead className="w-10 px-1">
                    <span className="sr-only">{t("data.columns.title")}</span>
                    <span className="flex items-center gap-1">
                      <SearchColumnsPopover table={table} />

                      {groups.length > 0 ? (
                        <SearchButtonGroupsCollapse
                          areAllGroupsCollapsed={areAllGroupsCollapsed}
                          onToggle={toggleAllGroupsCollapsed}
                        />
                      ) : (
                        <></>
                      )}
                    </span>
                  </TableHead>

                  {isSelectable ? (
                    <TableHead className="w-6 px-1 text-center">
                      <FormCheckbox
                        checked={areAllRowsSelected}
                        disabled={!canSelectRows && !areAllRowsSelected}
                        className="size-4"
                        aria-label={t("data.selection.selectAll")}
                        onCheckedChange={(checked) => {
                          toggleRowsSelected(selectableRowIds, checked)
                        }}
                      />
                    </TableHead>
                  ) : (
                    <></>
                  )}

                  <SortableContext items={headerColumnIds} strategy={horizontalListSortingStrategy}>
                    {headers.map((header) => {
                      return (
                        <SearchTableHead
                          key={header.id}
                          table={table}
                          header={header}
                          headerColumnIds={headerColumnIds}
                          columnWidth={columnWidths[header.column.id]}
                        />
                      )
                    })}
                  </SortableContext>
                </TableRow>
              )
            })}
          </TableHeader>

          <TableBody>
            {isLoading ? (
              Array.from({ length: skeletonItemsCount }).map((_, rowIndex) => {
                return (
                  <TableRow key={rowIndex}>
                    {Array.from({ length: totalColumnsCount }).map((__, cellIndex) => {
                      return (
                        <TableCell key={cellIndex}>
                          <Skeleton className="h-4 w-full" />
                        </TableCell>
                      )
                    })}
                  </TableRow>
                )
              })
            ) : isError ? (
              <></>
            ) : groups.length <= 0 ? (
              rows.map((row) => {
                return (
                  <SearchTableRow
                    key={row.id}
                    row={row}
                    cells={row.getVisibleCells()}
                    rowNumber={getRowNumber(row)}
                    isSelectable={isSelectable}
                    isSelectionDisabled={!canSelectRows || !row.getCanSelect()}
                    selectionTooltip={getRowSelectionTooltip?.(row.original) ?? null}
                    isSelected={rowSelection[row.id] ?? false}
                    onSelectedChange={toggleRowsSelected}
                    groupByColumnId={groupByColumnId}
                    columnWidths={columnWidths}
                    cellOverflow={preferences.cellOverflow}
                  />
                )
              })
            ) : (
              groups.map((group) => {
                return (
                  <Fragment key={group.key}>
                    <TableRow className="border-y border-border-default odd:bg-background-gray even:bg-background-gray hover:bg-background-gray">
                      <TableCell colSpan={totalColumnsCount} className="py-2.5">
                        <span className="flex items-center gap-2 text-base font-medium text-content-primary">
                          <Button
                            variant="ghost"
                            type="button"
                            className="px-1 py-0"
                            aria-expanded={!group.isCollapsed}
                            aria-label={
                              group.isCollapsed ? t("data.expandGroup") : t("data.collapseGroup")
                            }
                            onClick={() => {
                              toggleGroupCollapsed(group.key)
                            }}
                          >
                            <ChevronRight
                              size={18}
                              className={classNames("transition-transform duration-200", {
                                "rotate-90": !group.isCollapsed,
                              })}
                            />
                          </Button>

                          {isSelectable ? (
                            <FormCheckbox
                              checked={group.areAllRowsSelected}
                              disabled={!canSelectRows && !group.areAllRowsSelected}
                              className="size-4"
                              aria-label={t("data.selection.selectGroup")}
                              onCheckedChange={(checked) => {
                                toggleRowsSelected(group.selectableRowIds, checked)
                              }}
                            />
                          ) : (
                            <></>
                          )}

                          <BadgeHeadingContext value>{group.label}</BadgeHeadingContext>
                          <span className="text-sm font-normal text-content-secondary tabular-nums">
                            {isSelectable
                              ? t("data.selection.groupRowsCount", {
                                  selectedCount: group.selectedRowsCount,
                                  count: group.rows.length,
                                })
                              : format.number(group.rows.length)}
                          </span>
                        </span>
                      </TableCell>
                    </TableRow>

                    {group.isCollapsed ? (
                      <></>
                    ) : (
                      group.rows.map((row) => {
                        return (
                          <SearchTableRow
                            key={row.id}
                            row={row}
                            cells={row.getVisibleCells()}
                            rowNumber={getRowNumber(row)}
                            isSelectable={isSelectable}
                            isSelectionDisabled={!canSelectRows || !row.getCanSelect()}
                            selectionTooltip={getRowSelectionTooltip?.(row.original) ?? null}
                            isSelected={rowSelection[row.id] ?? false}
                            onSelectedChange={toggleRowsSelected}
                            groupByColumnId={groupByColumnId}
                            columnWidths={columnWidths}
                            cellOverflow={preferences.cellOverflow}
                          />
                        )
                      })
                    )}
                  </Fragment>
                )
              })
            )}
          </TableBody>
        </Table>
      </DndContext>

      {message == null ? <></> : <div className="sticky left-0 p-2 sm:p-3">{message}</div>}
    </div>
  )
}

interface SearchTableRowProps<Item extends RowData> {
  row: Row<SearchTableFeatures, Item>
  cells: Array<Cell<SearchTableFeatures, Item>>
  rowNumber: number
  isSelectable: boolean
  isSelectionDisabled: boolean
  selectionTooltip: string | null

  isSelected: boolean
  onSelectedChange: (rowIds: SearchRowId[], isSelected: boolean) => void

  groupByColumnId: SearchGroupBy
  columnWidths: ColumnSizingState
  cellOverflow: SearchCellOverflow
}

const SearchTableRowComponent = <Item extends RowData>(
  props: SearchTableRowProps<Item>,
): React.ReactNode => {
  const {
    row,
    cells,
    rowNumber,
    isSelectable,
    isSelectionDisabled,
    selectionTooltip,
    isSelected,
    onSelectedChange,
    groupByColumnId,
    columnWidths,
    cellOverflow,
  } = props
  const t = useTranslations()
  const format = useFormatter()

  const isWrapping = cellOverflow === SEARCH_CELL_OVERFLOW_WRAP

  const selectionCheckbox = (
    <FormCheckbox
      checked={isSelected}
      disabled={!isSelected && isSelectionDisabled}
      className="size-4"
      aria-label={t("data.selection.selectRow")}
      onCheckedChange={(checked) => {
        onSelectedChange([row.id], checked)
      }}
    />
  )

  return (
    <TableRow data-state={isSelected ? "selected" : undefined}>
      <TableCell className="w-10 px-1 text-center text-xs text-content-body tabular-nums">
        {format.number(rowNumber)}
      </TableCell>

      {isSelectable ? (
        <TableCell className="w-6 px-1 text-center">
          {selectionTooltip == null ? (
            selectionCheckbox
          ) : (
            <TooltipHelper label={selectionTooltip}>
              <span className="inline-flex">{selectionCheckbox}</span>
            </TooltipHelper>
          )}
        </TableCell>
      ) : (
        <></>
      )}

      {cells
        .filter((cell) => {
          return cell.column.id !== groupByColumnId
        })
        .map((cell) => {
          const columnWidth = columnWidths[cell.column.id]
          return (
            <TableCell
              key={cell.id}
              style={getSearchColumnSizeStyle(columnWidth)}
              className={classNames({
                "wrap-break-word whitespace-normal": isWrapping,
                "whitespace-nowrap": !isWrapping && columnWidth == null,
              })}
            >
              <div
                data-search-column-id={
                  getSearchColumnCanAutoWidth(cell.column.columnDef) ? cell.column.id : undefined
                }
                className={classNames({
                  "truncate *:max-w-full *:truncate": !isWrapping && columnWidth != null,
                })}
              >
                <SearchFlexRender cell={cell} />
              </div>
            </TableCell>
          )
        })}
    </TableRow>
  )
}

const SearchTableRow = memo(SearchTableRowComponent) as typeof SearchTableRowComponent
