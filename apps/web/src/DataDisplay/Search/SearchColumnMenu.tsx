import type { SortDirection } from "@repo/models/Entity"
import type { Column, RowData } from "@tanstack/react-table"
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Columns3,
  EyeOff,
  Group,
  Ungroup,
} from "lucide-react"
import { useRef } from "react"
import { useTranslations } from "use-intl"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "../../Design/DropdownMenu/DropdownMenu.tsx"
import type { SearchColumnId } from "./Search.ts"
import {
  getSearchColumnCanGroup,
  getSearchColumnLabel,
  getSearchColumnOrderMoved,
} from "./Search.ts"
import type { SearchTableFeatures } from "./SearchContext.tsx"
import { useSearch } from "./SearchContext.tsx"
import type { SearchTableInstance } from "./useSearchItems.tsx"

const SORT_DIRECTION_NONE_VALUE = ""

const keepMenuOpen = (event: Event): void => {
  event.preventDefault()
}

export interface SearchColumnMenuProps<Item extends RowData> {
  children: React.ReactElement
  table: SearchTableInstance<Item>
  column: Column<SearchTableFeatures, Item>
  headerColumnIds: SearchColumnId[]

  isOpen: boolean
  onOpenChange: (isOpen: boolean) => void
}

export const SearchColumnMenu = <Item extends RowData>(
  props: SearchColumnMenuProps<Item>,
): React.ReactNode => {
  const { children, table, column, headerColumnIds, isOpen, onOpenChange } = props
  const t = useTranslations()
  const triggerReference = useRef<HTMLButtonElement>(null)
  const { setColumnOrder, sort, grouping } = useSearch()

  const isSortable = sort.sortableColumnIds.includes(column.id)
  const isGroupable =
    getSearchColumnCanGroup(column.columnDef) && grouping.groupableColumnIds.includes(column.id)

  const headerColumnIndex = headerColumnIds.indexOf(column.id)
  const previousColumnId = headerColumnIds[headerColumnIndex - 1]
  const nextColumnId = headerColumnIds[headerColumnIndex + 1]

  const moveColumnTo = (targetColumnId: SearchColumnId): void => {
    setColumnOrder((previousColumnOrder) => {
      return getSearchColumnOrderMoved({
        columnOrder: previousColumnOrder,
        columnId: column.id,
        targetColumnId,
      })
    })
  }

  return (
    <DropdownMenu open={isOpen} onOpenChange={onOpenChange}>
      <DropdownMenuTrigger
        asChild
        ref={triggerReference}
        onPointerDown={(event) => {
          event.preventDefault()
        }}
        onClick={() => {
          onOpenChange(!isOpen)
        }}
      >
        {children}
      </DropdownMenuTrigger>

      <DropdownMenuContent
        className="min-w-56"
        updatePositionStrategy="always"
        onPointerDownOutside={(event) => {
          const isTriggerPressed =
            event.target instanceof Node &&
            (triggerReference.current?.contains(event.target) ?? false)
          if (isTriggerPressed) {
            event.preventDefault()
          }
        }}
      >
        {isSortable ? (
          <>
            <DropdownMenuRadioGroup
              value={sort.sortBy === column.id ? sort.sortDirection : SORT_DIRECTION_NONE_VALUE}
              onValueChange={(sortDirection) => {
                sort.setSort(column.id, sortDirection as SortDirection)
              }}
            >
              <DropdownMenuRadioItem value="asc" onSelect={keepMenuOpen}>
                <ArrowUp />
                {t("data.columns.sortAscending")}
              </DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="desc" onSelect={keepMenuOpen}>
                <ArrowDown />
                {t("data.columns.sortDescending")}
              </DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
            <DropdownMenuSeparator />
          </>
        ) : (
          <></>
        )}

        {isGroupable ? (
          <DropdownMenuItem
            onSelect={() => {
              grouping.setGroupBy(column.id)
            }}
          >
            <Group />
            {t("data.columns.groupByColumn")}
          </DropdownMenuItem>
        ) : (
          <></>
        )}
        {grouping.groupBy == null ? (
          <></>
        ) : (
          <DropdownMenuItem
            onSelect={() => {
              grouping.setGroupBy(null)
            }}
          >
            <Ungroup />
            {t("data.columns.groupByRemove")}
          </DropdownMenuItem>
        )}
        {isGroupable || grouping.groupBy != null ? <DropdownMenuSeparator /> : <></>}

        <DropdownMenuItem
          disabled={previousColumnId == null}
          onSelect={(event) => {
            keepMenuOpen(event)
            if (previousColumnId != null) {
              moveColumnTo(previousColumnId)
            }
          }}
        >
          <ArrowLeft />
          {t("data.columns.moveLeft")}
        </DropdownMenuItem>
        <DropdownMenuItem
          disabled={nextColumnId == null}
          onSelect={(event) => {
            keepMenuOpen(event)
            if (nextColumnId != null) {
              moveColumnTo(nextColumnId)
            }
          }}
        >
          <ArrowRight />
          {t("data.columns.moveRight")}
        </DropdownMenuItem>
        <DropdownMenuSeparator />

        <DropdownMenuItem
          onSelect={() => {
            column.toggleVisibility(false)
          }}
        >
          <EyeOff />
          {t("data.columns.hideColumn")}
        </DropdownMenuItem>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            <Columns3 />
            {t("data.columns.visibleColumns")}
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent className="max-h-(--radix-dropdown-menu-content-available-height) overflow-y-auto">
            {table.getAllLeafColumns().map((orderedColumn) => {
              return (
                <DropdownMenuCheckboxItem
                  key={orderedColumn.id}
                  checked={orderedColumn.getIsVisible()}
                  onCheckedChange={(isVisible) => {
                    orderedColumn.toggleVisibility(isVisible)
                  }}
                  onSelect={keepMenuOpen}
                >
                  {getSearchColumnLabel({
                    headerLabel: (orderedColumn.columnDef as { headerLabel?: unknown }).headerLabel,
                    header: orderedColumn.columnDef.header,
                    columnId: orderedColumn.id,
                  })}
                </DropdownMenuCheckboxItem>
              )
            })}
          </DropdownMenuSubContent>
        </DropdownMenuSub>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
