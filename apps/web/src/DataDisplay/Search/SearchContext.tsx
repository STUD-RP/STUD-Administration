import type { PaginationInformation } from "@repo/models/Entity"
import { BooleanZod } from "@repo/models/Entity"
import type {
  ColumnOrderState,
  ColumnSizingState,
  ColumnVisibilityState,
  ReactTable,
  RowData,
  RowSelectionState,
  TableState,
} from "@tanstack/react-table"
import {
  columnOrderingFeature,
  columnResizingFeature,
  columnSizingFeature,
  columnVisibilityFeature,
  rowSelectionFeature,
  tableFeatures,
  useTable,
} from "@tanstack/react-table"
import { useTanStackTableDevtools } from "@tanstack/react-table-devtools"
import { createContext, use, useCallback, useMemo, useState } from "react"
import * as z from "zod"
import { useLocalStorage } from "../../Hook/useLocalStorage.ts"
import type { SearchCellOverflow, SearchColumn, SearchGrouping, SearchSort } from "./Search.ts"
import {
  getSearchColumnIds,
  SEARCH_CELL_OVERFLOW_DEFAULT,
  SEARCH_CELL_OVERFLOWS,
} from "./Search.ts"

export const searchTableFeatures = tableFeatures({
  columnVisibilityFeature,
  columnOrderingFeature,
  columnSizingFeature,
  columnResizingFeature,
  rowSelectionFeature,
})
export type SearchTableFeatures = typeof searchTableFeatures

const SEARCH_PREFERENCES_VERSION = 1

export interface SearchPreferences {
  columnOrder: ColumnOrderState
  columnVisibility: ColumnVisibilityState
  columnSizing: ColumnSizingState

  cellOverflow: SearchCellOverflow
}

const SearchPreferencesZodObject = z.object({
  columnOrder: z.array(z.string()),
  columnVisibility: z.record(z.string(), BooleanZod),
  columnSizing: z.record(z.string(), z.number()),
  cellOverflow: z.enum(SEARCH_CELL_OVERFLOWS),
})

interface SearchContextValue {
  preferences: SearchPreferences
  initialPreferences: SearchPreferences
  setColumnOrder: (columnOrder: React.SetStateAction<ColumnOrderState>) => void
  setColumnVisibility: (columnVisibility: React.SetStateAction<ColumnVisibilityState>) => void
  setColumnSizing: (columnSizing: React.SetStateAction<ColumnSizingState>) => void
  setCellOverflow: (cellOverflow: React.SetStateAction<SearchCellOverflow>) => void
  resetPreferences: () => void

  grouping: SearchGrouping

  rowSelection: RowSelectionState
  setRowSelection: (rowSelection: React.SetStateAction<RowSelectionState>) => void
  canSelectRows: boolean

  sort: SearchSort
  paginationInformation: PaginationInformation
  isLoading: boolean
  isError: boolean
}

const SearchContext = createContext<SearchContextValue | null>(null)

export const useSearch = (): SearchContextValue => {
  const context = use(SearchContext)
  if (context == null) {
    throw new Error('"useSearch" must be used within a "SearchProvider".')
  }
  return context
}

const getInitialPreferences = <Item extends RowData>(input: {
  columns: Array<SearchColumn<Item>>
  columnVisibility: ColumnVisibilityState
}): SearchPreferences => {
  return {
    columnOrder: getSearchColumnIds(input.columns),
    columnVisibility: input.columnVisibility,
    columnSizing: {},
    cellOverflow: SEARCH_CELL_OVERFLOW_DEFAULT,
  }
}

/**
 * Reconciles preferences persisted before the columns changed: unknown columns are dropped and newly added ones are appended, so a released column change never corrupts a saved layout.
 */
const migratePreferences = (
  persistedPreferences: SearchPreferences,
  initialPreferences: SearchPreferences,
): SearchPreferences => {
  const knownColumnIds = new Set(initialPreferences.columnOrder)

  const columnOrder = persistedPreferences.columnOrder.filter((columnId) => {
    return knownColumnIds.has(columnId)
  })
  const missingColumnIds = initialPreferences.columnOrder.filter((columnId) => {
    return !columnOrder.includes(columnId)
  })

  const keepKnownColumns = <Value,>(record: Record<string, Value>): Record<string, Value> => {
    return Object.fromEntries(
      Object.entries(record).filter(([columnId]) => {
        return knownColumnIds.has(columnId)
      }),
    )
  }

  return {
    columnOrder: [...columnOrder, ...missingColumnIds],
    columnVisibility: {
      ...initialPreferences.columnVisibility,
      ...keepKnownColumns(persistedPreferences.columnVisibility),
    },
    columnSizing: keepKnownColumns(persistedPreferences.columnSizing),
    cellOverflow: persistedPreferences.cellOverflow,
  }
}

export interface SearchProviderProps<Item extends RowData> extends React.PropsWithChildren {
  /**
   * Namespace the preferences are persisted under, unique per search table.
   */
  preferencesKey: string

  columns: Array<SearchColumn<Item>>

  /**
   * Columns hidden by default, by column id. Columns missing from this record are visible.
   */
  initialColumnVisibility?: ColumnVisibilityState

  /**
   * Whether the items are still those of the previous search while the new one loads. Rows cannot be selected meanwhile, as they are about to be replaced.
   */
  isShowingPreviousItems?: boolean

  sort: SearchSort
  grouping: SearchGrouping
  paginationInformation: PaginationInformation
  isLoading: boolean
  isError: boolean
}

const COLUMN_VISIBILITY_DEFAULT: ColumnVisibilityState = {}

export const SearchProvider = <Item extends RowData>(
  props: SearchProviderProps<Item>,
): React.ReactNode => {
  const {
    children,
    preferencesKey,
    columns,
    initialColumnVisibility = COLUMN_VISIBILITY_DEFAULT,
    isShowingPreviousItems = false,
    sort,
    grouping,
    paginationInformation,
    isLoading,
    isError,
  } = props

  const initialPreferences = useMemo(() => {
    return getInitialPreferences({ columns, columnVisibility: initialColumnVisibility })
  }, [columns, initialColumnVisibility])

  const { value: preferences, setValue: setPreferences } = useLocalStorage<SearchPreferences>({
    key: preferencesKey,
    initialValue: initialPreferences,
    schemaZod: SearchPreferencesZodObject,
    version: SEARCH_PREFERENCES_VERSION,
    migrate: migratePreferences,
  })

  const setPreference = useCallback(
    <Key extends keyof SearchPreferences>(key: Key) => {
      return (action: React.SetStateAction<SearchPreferences[Key]>): void => {
        setPreferences((previousPreferences) => {
          return {
            ...previousPreferences,
            [key]: typeof action === "function" ? action(previousPreferences[key]) : action,
          }
        })
      }
    },
    [setPreferences],
  )

  const setColumnOrder = useMemo(() => {
    return setPreference("columnOrder")
  }, [setPreference])

  const setColumnVisibility = useMemo(() => {
    return setPreference("columnVisibility")
  }, [setPreference])

  const setColumnSizing = useMemo(() => {
    return setPreference("columnSizing")
  }, [setPreference])

  const setCellOverflow = useMemo(() => {
    return setPreference("cellOverflow")
  }, [setPreference])

  const resetPreferences = useCallback((): void => {
    setPreferences(initialPreferences)
  }, [initialPreferences, setPreferences])

  const [rowSelection, setRowSelection] = useState<RowSelectionState>({})

  const contextValue = useMemo((): SearchContextValue => {
    return {
      preferences,
      initialPreferences,
      setColumnOrder,
      setColumnVisibility,
      setColumnSizing,
      setCellOverflow,
      resetPreferences,
      rowSelection,
      setRowSelection,
      canSelectRows: !isShowingPreviousItems,
      sort,
      grouping,
      paginationInformation,
      isLoading,
      isError,
    }
  }, [
    initialPreferences,
    preferences,
    setColumnOrder,
    setColumnVisibility,
    setColumnSizing,
    setCellOverflow,
    resetPreferences,
    rowSelection,
    isShowingPreviousItems,
    sort,
    grouping,
    paginationInformation,
    isLoading,
    isError,
  ])

  return <SearchContext value={contextValue}>{children}</SearchContext>
}

export interface UseSearchTableInput<Item extends RowData> {
  items: Item[]
  columns: Array<SearchColumn<Item>>

  getRowId?: (item: Item) => string
  getRowCanSelect?: (item: Item) => boolean
}

interface SearchTableSelectedState {
  columnResizing: TableState<SearchTableFeatures>["columnResizing"]
}

const selectSearchTableState = (
  state: TableState<SearchTableFeatures>,
): SearchTableSelectedState => {
  return { columnResizing: state.columnResizing }
}

/**
 * Sorting is server-side, so no sorting feature is registered: the table only renders the items it is given, in the order the API returned them.
 */
export const useSearchTable = <Item extends RowData>(
  input: UseSearchTableInput<Item>,
): ReactTable<SearchTableFeatures, Item, SearchTableSelectedState> => {
  const { items, columns, getRowId, getRowCanSelect } = input
  const {
    preferences,
    setColumnOrder,
    setColumnVisibility,
    setColumnSizing,
    rowSelection,
    setRowSelection,
  } = useSearch()

  const state = useMemo(() => {
    return {
      columnOrder: preferences.columnOrder,
      columnVisibility: preferences.columnVisibility,
      columnSizing: preferences.columnSizing,
      rowSelection,
    }
  }, [
    preferences.columnOrder,
    preferences.columnVisibility,
    preferences.columnSizing,
    rowSelection,
  ])

  const table = useTable(
    {
      key: "search-table",
      features: searchTableFeatures,
      data: items,
      columns,
      enableColumnResizing: true,
      columnResizeMode: "onChange",
      enableRowSelection:
        getRowId == null || getRowCanSelect == null
          ? getRowId != null
          : (row) => {
              return getRowCanSelect(row.original)
            },
      getRowId,
      state,
      onColumnOrderChange: setColumnOrder,
      onColumnVisibilityChange: setColumnVisibility,
      onColumnSizingChange: setColumnSizing,
      onRowSelectionChange: setRowSelection,
    },
    selectSearchTableState,
  )
  useTanStackTableDevtools(table)
  return table
}
