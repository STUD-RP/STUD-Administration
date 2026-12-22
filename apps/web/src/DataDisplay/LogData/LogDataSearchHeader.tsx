import type { CalendarDayRange } from "@repo/models/Entity"
import type {
  LogAction,
  LogDataFilterValues,
  LogDataSearchFilters,
  LogDataSearchQuery,
  LogDataTable,
} from "@repo/models/LogData"
import { LOG_ACTIONS } from "@repo/models/LogData"
import { useMemo } from "react"
import { useTranslations } from "use-intl"
import { useSortedByLabel } from "../../Hook/useSortedByLabel.ts"
import type { SearchFilter, SearchFilterDateRange } from "../Search/SearchFilters.tsx"
import { SearchHeader } from "../Search/SearchHeader.tsx"
import { LogDataActionBadge } from "./LogDataActionBadge.tsx"
import { LogDataTableBadge } from "./LogDataTableBadge.tsx"
import { getLogDataFieldConfig, LOG_DATA_REGISTRY } from "./registry/_registry.ts"

export interface LogDataSearchHeaderProps {
  /** `null` when the history spans every entity. */
  entityTable: LogDataTable | null

  query: LogDataSearchQuery["query"]
  onQueryChange: (query: string | null) => void

  filters: LogDataSearchFilters
  onFiltersChange: (filters: LogDataSearchFilters) => void
  filterValues: LogDataFilterValues

  modifiedAtRange: CalendarDayRange
  onModifiedAtRangeChange: (modifiedAtRange: CalendarDayRange) => void
}

export const LogDataSearchHeader: React.FC<LogDataSearchHeaderProps> = (props) => {
  const {
    entityTable,
    query,
    onQueryChange,
    filters,
    onFiltersChange,
    filterValues,
    modifiedAtRange,
    onModifiedAtRangeChange,
  } = props
  const t = useTranslations()

  const tablesSorted = useSortedByLabel({
    values: filterValues.tables,
    getLabel: (table) => {
      return t(LOG_DATA_REGISTRY[table].labelKey)
    },
  })

  const fieldLabels = useMemo((): Map<string, string> => {
    const labels = new Map<string, string>()
    for (const fieldValue of filterValues.fields) {
      const { table, field } = fieldValue
      const fieldLabel = t(getLogDataFieldConfig(fieldValue).labelKey)
      const label =
        entityTable == null ? `${t(LOG_DATA_REGISTRY[table].labelKey)} - ${fieldLabel}` : fieldLabel
      const labelOfOtherTables = labels.get(field)
      labels.set(field, labelOfOtherTables == null ? label : `${labelOfOtherTables}, ${label}`)
    }
    return labels
  }, [entityTable, filterValues.fields, t])
  const fieldsSorted = useSortedByLabel({
    values: [...fieldLabels.keys()],
    getLabel: (field) => {
      return fieldLabels.get(field) ?? field
    },
  })

  const searchFilters = useMemo((): SearchFilter[] => {
    const tableFilter: SearchFilter = {
      id: "table",
      label: t("LogData.entity"),
      data: tablesSorted.map((table) => {
        return {
          value: table,
          label: t(LOG_DATA_REGISTRY[table].labelKey),
          display: <LogDataTableBadge table={table} />,
        }
      }),
      selectedValues: filters.table ?? [],
      onSelect: (table) => {
        onFiltersChange({ ...filters, table: table as LogDataTable[] })
      },
    }

    return [
      ...(entityTable == null ? [tableFilter] : []),
      {
        id: "action",
        label: t("LogData.action.label"),
        data: LOG_ACTIONS.map((action) => {
          return {
            value: action,
            label: t(`LogData.action.values.${action}`),
            display: <LogDataActionBadge action={action} />,
          }
        }),
        selectedValues: filters.action ?? [],
        onSelect: (action) => {
          onFiltersChange({ ...filters, action: action as LogAction[] })
        },
      },
      {
        id: "field",
        label: t("LogData.field"),
        data: fieldsSorted.map((field) => {
          return { value: field, label: fieldLabels.get(field) ?? field }
        }),
        selectedValues: filters.field ?? [],
        onSelect: (field) => {
          onFiltersChange({ ...filters, field })
        },
      },
      {
        id: "modifiedBy",
        label: t("LogData.modifiedBy"),
        data: filterValues.modifiedBy.map((user) => {
          return { value: user.id, label: user.displayName }
        }),
        selectedValues: filters.modifiedBy ?? [],
        onSelect: (modifiedBy) => {
          onFiltersChange({ ...filters, modifiedBy })
        },
      },
    ]
  }, [
    entityTable,
    filters,
    onFiltersChange,
    filterValues.modifiedBy,
    tablesSorted,
    fieldsSorted,
    fieldLabels,
    t,
  ])

  const dateRangeFilters = useMemo((): SearchFilterDateRange[] => {
    return [
      {
        id: "modifiedAt",
        label: t("LogData.modifiedAt"),
        value: modifiedAtRange,
        onChange: onModifiedAtRangeChange,
      },
    ]
  }, [modifiedAtRange, onModifiedAtRangeChange, t])

  return (
    <SearchHeader
      query={query}
      onQueryChange={onQueryChange}
      filters={searchFilters}
      dateRangeFilters={dateRangeFilters}
      onFiltersReset={() => {
        onFiltersChange({ table: null, action: null, field: null, modifiedBy: null })
      }}
    />
  )
}
