import type { PaginationInformation, SortDirection } from "@repo/models/Entity"
import type { LogData, LogDataSortableField } from "@repo/models/LogData"
import { LOG_DATA_SORTABLE_FIELDS } from "@repo/models/LogData"
import { Link } from "@tanstack/react-router"
import { useMemo } from "react"
import { useTranslations } from "use-intl"
import { Button } from "../../Design/Button/Button.tsx"
import { DateDisplay } from "../DateDisplay/DateDisplay.tsx"
import type { SearchColumn } from "../Search/Search.ts"
import {
  SearchActionGroup,
  SearchActionsContainer,
  SearchMainLayout,
} from "../Search/SearchActionsContainer.tsx"
import { SearchProvider } from "../Search/SearchContext.tsx"
import type { SearchEmptyProps } from "../Search/SearchEmpty.tsx"
import { SearchEmpty } from "../Search/SearchEmpty.tsx"
import { SearchPagination } from "../Search/SearchPagination.tsx"
import { SearchTable } from "../Search/SearchTable.tsx"
import { useSearchGrouping } from "../Search/useSearchGrouping.ts"
import { useSearchSort } from "../Search/useSearchSort.ts"
import { LogDataActionBadge } from "./LogDataActionBadge.tsx"
import type { LogDataSearchHeaderProps } from "./LogDataSearchHeader.tsx"
import { LogDataSearchHeader } from "./LogDataSearchHeader.tsx"
import { LogDataTableBadge } from "./LogDataTableBadge.tsx"
import { getLogDataFieldConfig, LOG_DATA_REGISTRY } from "./registry/_registry.ts"

interface LogDataValueDisplayProps extends Pick<LogData, "table" | "field"> {
  value: unknown
}
const LogDataValueDisplay: React.FC<LogDataValueDisplayProps> = (props) => {
  const { table, field, value } = props

  if (field == null || value == null) {
    return <></>
  }

  const { Display } = getLogDataFieldConfig({ table, field })
  return <Display value={value} />
}

/**
 * The history of one entity holds its own header, as it lives in a tab. The page of the global history renders {@link LogDataSearchHeader} in the header of the app.
 */
export interface LogDataSearchUIProps extends LogDataSearchHeaderProps {
  items: LogData[]

  paginationInformation: PaginationInformation
  isLoading: boolean
  isError: boolean

  hasActiveFilters: boolean
  onFiltersReset: SearchEmptyProps["onFiltersReset"]

  sortBy: LogDataSortableField
  sortDirection: SortDirection
  onSortChange: (sort: { sortBy: LogDataSortableField; sortDirection: SortDirection }) => void

  groupBy: LogDataSortableField | null
  onGroupByChange: (groupBy: LogDataSortableField | null) => void

  goToPage: (page: number) => void | Promise<void>
}

export const LogDataSearchUI: React.FC<LogDataSearchUIProps> = (props) => {
  const {
    items,
    paginationInformation,
    isLoading,
    isError,
    hasActiveFilters,
    onFiltersReset,
    sortBy,
    sortDirection,
    onSortChange,
    groupBy,
    onGroupByChange,
    goToPage,
    ...headerProps
  } = props
  const { entityTable, query } = headerProps
  const t = useTranslations()

  const isGlobal = entityTable == null

  const columns = useMemo((): Array<SearchColumn<LogData>> => {
    const entityColumns: Array<SearchColumn<LogData>> = [
      {
        accessorKey: "table",
        header: t("LogData.entity"),
        cell: ({ getValue }) => {
          return <LogDataTableBadge table={getValue<LogData["table"]>()} />
        },
      },
      {
        accessorKey: "entityName",
        header: t("LogData.entityName"),
        enableGrouping: false,
        cell: ({ row }) => {
          const { table, entityId, entityName } = row.original
          return (
            <Button variant="link" className="inline-block text-left align-bottom" asChild>
              <Link {...LOG_DATA_REGISTRY[table].getLinkProps(entityId)}>{entityName}</Link>
            </Button>
          )
        },
      },
    ]

    return [
      {
        accessorKey: "modifiedAt",
        header: t("LogData.modifiedAt"),
        cell: ({ getValue }) => {
          return (
            <DateDisplay value={getValue<LogData["modifiedAt"]>()} variant="dateTimeShortMonth" />
          )
        },
      },
      {
        id: "modifiedBy",
        accessorFn: (logData) => {
          return logData.modifiedBy?.displayName ?? null
        },
        header: t("LogData.modifiedBy"),
        enableGrouping: false,
      },
      ...(isGlobal ? entityColumns : []),
      {
        accessorKey: "action",
        header: t("LogData.action.label"),
        cell: ({ getValue }) => {
          return <LogDataActionBadge action={getValue<LogData["action"]>()} />
        },
      },
      {
        accessorKey: "field",
        header: t("LogData.field"),
        cell: ({ row }) => {
          const { table, field } = row.original
          return field == null ? null : t(getLogDataFieldConfig({ table, field }).labelKey)
        },
      },
      {
        accessorKey: "oldValue",
        header: t("LogData.oldValue"),
        enableGrouping: false,
        cell: ({ row, getValue }) => {
          return (
            <LogDataValueDisplay
              table={row.original.table}
              field={row.original.field}
              value={getValue()}
            />
          )
        },
      },
      {
        accessorKey: "newValue",
        header: t("LogData.newValue"),
        enableGrouping: false,
        cell: ({ row, getValue }) => {
          return (
            <LogDataValueDisplay
              table={row.original.table}
              field={row.original.field}
              value={getValue()}
            />
          )
        },
      },
    ]
  }, [isGlobal, t])

  const sort = useSearchSort({
    sortableColumnIds: LOG_DATA_SORTABLE_FIELDS,
    sortBy,
    sortDirection,
    onSortChange,
  })

  const grouping = useSearchGrouping({
    groupableColumnIds: LOG_DATA_SORTABLE_FIELDS,
    groupBy,
    onGroupByChange,
  })

  return (
    <SearchMainLayout asSection={!isGlobal}>
      {isGlobal ? (
        <></>
      ) : (
        <div className="flex shrink-0 items-center gap-3">
          <LogDataSearchHeader {...headerProps} />
        </div>
      )}

      <SearchProvider
        preferencesKey={
          isGlobal ? "logData.searchGlobal.preferences" : "logData.search.preferences"
        }
        columns={columns}
        sort={sort}
        grouping={grouping}
        paginationInformation={paginationInformation}
        isLoading={isLoading}
        isError={isError}
      >
        <SearchTable
          items={items}
          columns={columns}
          emptyState={
            <SearchEmpty
              query={query}
              hasActiveFilters={hasActiveFilters}
              onFiltersReset={onFiltersReset}
            />
          }
        />

        <SearchActionsContainer>
          <SearchActionGroup />

          <SearchPagination
            paginationInformation={paginationInformation}
            isLoading={isLoading}
            goToPage={goToPage}
          />

          <SearchActionGroup />
        </SearchActionsContainer>
      </SearchProvider>
    </SearchMainLayout>
  )
}
