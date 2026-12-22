import type { DragEndEvent } from "@dnd-kit/core"
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core"
import { restrictToVerticalAxis } from "@dnd-kit/modifiers"
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import type { Column, RowData } from "@tanstack/react-table"
import {
  ArrowUpDown,
  Columns3,
  Ellipsis,
  Eye,
  EyeOff,
  Group,
  GripVertical,
  RotateCcw,
  WrapText,
} from "lucide-react"
import { RadioGroup as RadioGroupPrimitive } from "radix-ui"
import { useTranslations } from "use-intl"
import { classNames } from "../../configuration.ts"
import { Button } from "../../Design/Button/Button.tsx"
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "../../Design/Popover/Popover.tsx"
import type { ToggleGroupOption } from "../../Design/ToggleGroup/ToggleGroup.tsx"
import { ToggleGroup } from "../../Design/ToggleGroup/ToggleGroup.tsx"
import { TooltipHelper } from "../../Design/Tooltip/Tooltip.tsx"
import type { SearchCellOverflow } from "./Search.ts"
import {
  getSearchColumnCanGroup,
  getSearchColumnLabel,
  SEARCH_CELL_OVERFLOW_TRUNCATE,
  SEARCH_CELL_OVERFLOW_WRAP,
} from "./Search.ts"
import { SearchSortIcon } from "./SearchButtonHeaderSort.tsx"
import type { SearchTableFeatures, useSearchTable } from "./SearchContext.tsx"
import { useSearch } from "./SearchContext.tsx"

const GROUP_BY_NONE_VALUE = ""

interface SearchCellOverflowToggleProps {}
const SearchCellOverflowToggle: React.FC<SearchCellOverflowToggleProps> = () => {
  const t = useTranslations()
  const { preferences, setCellOverflow } = useSearch()

  const options: Array<ToggleGroupOption<SearchCellOverflow>> = [
    {
      value: SEARCH_CELL_OVERFLOW_TRUNCATE,
      label: t("data.columns.cellOverflow.truncate"),
      icon: <Ellipsis size={16} />,
    },
    {
      value: SEARCH_CELL_OVERFLOW_WRAP,
      label: t("data.columns.cellOverflow.wrap"),
      icon: <WrapText size={16} />,
    },
  ]

  return (
    <div className="mt-1 flex items-center justify-between gap-2 border-t border-border-default px-1 pt-2">
      <span className="text-sm text-content-secondary">{t("data.columns.cellOverflow.label")}</span>

      <ToggleGroup
        label={t("data.columns.cellOverflow.label")}
        options={options}
        value={preferences.cellOverflow}
        onValueChange={setCellOverflow}
      />
    </div>
  )
}

interface SearchColumnsPopoverRowProps<Item extends RowData> {
  column: Column<SearchTableFeatures, Item>
}

const SearchColumnsPopoverRow = <Item extends RowData>(
  props: SearchColumnsPopoverRowProps<Item>,
): React.ReactNode => {
  const { column } = props
  const t = useTranslations()
  const { preferences, setColumnVisibility, sort, grouping } = useSearch()

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: column.id,
  })

  const isVisible = preferences.columnVisibility[column.id] ?? true
  const columnLabel = getSearchColumnLabel({
    headerLabel: (column.columnDef as { headerLabel?: unknown }).headerLabel,
    header: column.columnDef.header,
    columnId: column.id,
  })

  const isSortable = sort.sortableColumnIds.includes(column.id)
  const isSorted = sort.sortBy === column.id

  return (
    <li
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.8 : 1,
      }}
      className={classNames("flex items-center gap-1 rounded-md px-1 py-0.5", {
        "bg-background-gray shadow-md": isDragging,
      })}
    >
      <TooltipHelper
        label={isVisible ? t("data.columns.hideColumn") : t("data.columns.showColumn")}
      >
        <Button
          variant="ghost"
          type="button"
          className={classNames("px-1 py-0", {
            "text-primary": isVisible,
            "text-content-secondary": !isVisible,
          })}
          aria-pressed={isVisible}
          aria-label={isVisible ? t("data.columns.hideColumn") : t("data.columns.showColumn")}
          onClick={() => {
            setColumnVisibility((previousColumnVisibility) => {
              return { ...previousColumnVisibility, [column.id]: !isVisible }
            })
          }}
        >
          {isVisible ? <Eye size={18} /> : <EyeOff size={18} />}
        </Button>
      </TooltipHelper>

      <TooltipHelper label={t("data.columns.dragHandle")}>
        <Button
          {...attributes}
          {...listeners}
          variant="ghost"
          type="button"
          aria-label={t("data.columns.reorderColumn")}
          className="cursor-grab touch-none p-1 text-content-secondary hover:text-content-primary active:cursor-grabbing"
        >
          <GripVertical size={16} />
        </Button>
      </TooltipHelper>

      {isSortable ? (
        <Button
          variant="ghost"
          type="button"
          className="min-w-0 flex-1 justify-between gap-1 py-0 pr-0 pl-1 font-normal"
          aria-label={`${t("data.columns.sortColumn")} - ${columnLabel}`}
          onClick={() => {
            sort.toggleSort(column.id)
          }}
        >
          <span className="min-w-0 truncate">{columnLabel}</span>
          <span className="mr-1 flex w-3.5 shrink-0 justify-center">
            {isSorted ? <SearchSortIcon sortDirection={sort.sortDirection} /> : <></>}
          </span>
        </Button>
      ) : (
        <>
          <span className="min-w-0 flex-1 truncate px-1 text-sm">{columnLabel}</span>
          <span className="mr-1 flex w-3.5 shrink-0 justify-center" />
        </>
      )}

      {getSearchColumnCanGroup(column.columnDef) &&
      grouping.groupableColumnIds.includes(column.id) ? (
        <TooltipHelper label={t("data.columns.groupByColumn")}>
          <RadioGroupPrimitive.Item
            value={column.id}
            aria-label={t("data.columns.groupByColumn")}
            className="flex size-4 shrink-0 items-center justify-center rounded-full border border-gray data-checked:border-primary"
          >
            <RadioGroupPrimitive.Indicator className="size-2 rounded-full bg-primary" />
          </RadioGroupPrimitive.Item>
        </TooltipHelper>
      ) : (
        <span className="size-4 shrink-0" />
      )}
    </li>
  )
}

export interface SearchColumnsPopoverProps<Item extends RowData> {
  table: ReturnType<typeof useSearchTable<Item>>
}

export const SearchColumnsPopover = <Item extends RowData>(
  props: SearchColumnsPopoverProps<Item>,
): React.ReactNode => {
  const { table } = props
  const t = useTranslations()
  const { preferences, setColumnOrder, grouping, resetPreferences } = useSearch()

  const sensors = useSensors(
    useSensor(MouseSensor),
    useSensor(TouchSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const orderedColumns = preferences.columnOrder
    .map((columnId) => {
      return table.getColumn(columnId)
    })
    .filter((column) => {
      return column != null
    })

  const sortableColumnIds = orderedColumns.map((column) => {
    return column.id
  })

  const handleDragEnd = (event: DragEndEvent): void => {
    const { active, over } = event
    if (over == null || active.id === over.id) {
      return
    }
    setColumnOrder((previousColumnOrder) => {
      const oldIndex = previousColumnOrder.indexOf(String(active.id))
      const newIndex = previousColumnOrder.indexOf(String(over.id))
      if (oldIndex === -1 || newIndex === -1) {
        return previousColumnOrder
      }
      return arrayMove(previousColumnOrder, oldIndex, newIndex)
    })
  }

  return (
    <Popover>
      <TooltipHelper label={t("data.columns.title")}>
        <PopoverTrigger asChild>
          <Button
            variant="subtle"
            type="button"
            className="px-1"
            aria-label={t("data.columns.title")}
          >
            <Columns3 size={18} />
          </Button>
        </PopoverTrigger>
      </TooltipHelper>

      <PopoverContent align="start" className="w-90 gap-2" aria-label={t("data.columns.title")}>
        <PopoverHeader className="flex-row items-start justify-between gap-2">
          <div className="flex flex-col gap-1">
            <PopoverTitle className="flex items-center gap-2">
              <Columns3 size={16} className="text-primary" />
              {t("data.columns.title")}
            </PopoverTitle>
            <PopoverDescription>{t("data.columns.description")}</PopoverDescription>
          </div>

          <TooltipHelper label={t("data.columns.reset")}>
            <Button
              variant="ghost"
              type="button"
              className="shrink-0 px-1 py-0"
              aria-label={t("data.columns.reset")}
              onClick={resetPreferences}
            >
              <RotateCcw size={16} />
            </Button>
          </TooltipHelper>
        </PopoverHeader>

        <RadioGroupPrimitive.Root
          value={grouping.groupBy ?? GROUP_BY_NONE_VALUE}
          onValueChange={(groupBy) => {
            grouping.setGroupBy(groupBy === GROUP_BY_NONE_VALUE ? null : groupBy)
          }}
          className="max-h-[min(32rem,calc(100dvh-20rem))] overflow-y-auto"
        >
          <div className="mb-1 flex items-center gap-1 px-1 text-xs text-content-secondary">
            <span className="w-7" />
            <span className="w-6" />
            <span className="flex-1 px-1">{t("data.columns.columnHeader")}</span>
            <TooltipHelper label={t("data.columns.sortHeader")}>
              <span className="mr-1 flex w-3.5 shrink-0 justify-center">
                <ArrowUpDown size={14} />
              </span>
            </TooltipHelper>
            <TooltipHelper label={t("data.columns.groupByHeader")}>
              <Group size={14} />
            </TooltipHelper>
          </div>

          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            modifiers={[restrictToVerticalAxis]}
            onDragEnd={handleDragEnd}
          >
            <SortableContext items={sortableColumnIds} strategy={verticalListSortingStrategy}>
              <ul className="flex flex-col gap-0.5">
                {orderedColumns.map((column) => {
                  return <SearchColumnsPopoverRow key={column.id} column={column} />
                })}
              </ul>
            </SortableContext>
          </DndContext>

          <label className="mt-1 flex items-center gap-1 border-t border-border-default px-1 pt-2 text-sm text-content-secondary">
            <span className="w-7" />
            <span className="w-6" />
            <span className="flex-1 px-1">{t("data.columns.groupByNone")}</span>
            <span className="mr-1 flex w-3.5 shrink-0 justify-center" />
            <RadioGroupPrimitive.Item
              value={GROUP_BY_NONE_VALUE}
              className="flex size-4 shrink-0 items-center justify-center rounded-full border border-gray data-checked:border-primary"
            >
              <RadioGroupPrimitive.Indicator className="size-2 rounded-full bg-primary" />
            </RadioGroupPrimitive.Item>
          </label>
        </RadioGroupPrimitive.Root>

        <SearchCellOverflowToggle />
      </PopoverContent>
    </Popover>
  )
}
