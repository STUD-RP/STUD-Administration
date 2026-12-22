import { deduplicateBy } from "@repo/utils/array"
import type { QueryKey } from "@tanstack/react-query"
import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { useMemo } from "react"
import { useBoolean } from "../../Hook/useBoolean.ts"
import type { UseInfiniteSearchInput } from "../../Hook/useInfiniteSearch.ts"
import { INFINITE_SEARCH_STALE_TIME, useInfiniteSearch } from "../../Hook/useInfiniteSearch.ts"
import type { ComboboxSearch } from "./Combobox.tsx"

export interface SearchableComboboxSelectedItemsQueryInput {
  values: string[]
  signal: AbortSignal
}

export interface UseSearchableComboboxInput<Item> {
  queryKey: QueryKey
  queryPage: UseInfiniteSearchInput<Item>["queryPage"]
  querySelectedItems: (input: SearchableComboboxSelectedItemsQueryInput) => Promise<Item[]>
  getItemValue: (item: Item) => string
  selectedValues: string[]
  isEnabled: boolean
}

export interface UseSearchableComboboxOutput<Item> {
  items: Item[]
  search: ComboboxSearch
  onOpenChange: (isOpen: boolean) => void
}

export const useSearchableCombobox = <Item>(
  input: UseSearchableComboboxInput<Item>,
): UseSearchableComboboxOutput<Item> => {
  const { queryKey, queryPage, querySelectedItems, getItemValue, selectedValues, isEnabled } = input

  const { value: isOpen, setValue: setIsOpen } = useBoolean({ initialValue: false })

  const { items: loadedItems, search } = useInfiniteSearch({
    queryKey,
    queryPage,
    isEnabled: isEnabled && isOpen,
  })

  const sortedSelectedValues = useMemo(() => {
    return selectedValues.toSorted()
  }, [selectedValues])
  const hasSelectedValues = sortedSelectedValues.length > 0

  const { data: selectedItemsData } = useQuery({
    queryKey: [...queryKey, "selected", sortedSelectedValues],
    queryFn: async ({ signal }) => {
      return await querySelectedItems({ values: sortedSelectedValues, signal })
    },
    enabled: isEnabled && hasSelectedValues,
    placeholderData: keepPreviousData,
    staleTime: INFINITE_SEARCH_STALE_TIME,
  })

  const items = useMemo(() => {
    const selectedItems = hasSelectedValues ? (selectedItemsData ?? []) : []
    return deduplicateBy([...loadedItems, ...selectedItems], getItemValue)
  }, [loadedItems, selectedItemsData, hasSelectedValues, getItemValue])

  return { items, search, onOpenChange: setIsOpen }
}
