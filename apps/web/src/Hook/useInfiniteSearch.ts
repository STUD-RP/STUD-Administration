import type { DataWithPagination } from "@repo/models/Entity"
import { calculateMillisecondsFromDuration } from "@repo/utils/date"
import type { QueryKey } from "@tanstack/react-query"
import { useInfiniteQuery } from "@tanstack/react-query"
import { useMemo, useState } from "react"
import type { ComboboxSearch } from "../Design/Combobox/Combobox.tsx"
import { useDebounce } from "./useDebounce.ts"

export const INFINITE_SEARCH_STALE_TIME = calculateMillisecondsFromDuration({
  duration: { amount: 1, unit: "minute" },
})

export interface InfiniteSearchPageQueryInput {
  searchValue: string
  page: number
  signal: AbortSignal
}

export interface UseInfiniteSearchInput<Item> {
  queryKey: QueryKey
  queryPage: (input: InfiniteSearchPageQueryInput) => Promise<DataWithPagination<Item[]>>
  isEnabled: boolean
}

export interface UseInfiniteSearchOutput<Item> {
  items: Item[]
  search: ComboboxSearch
}

export const useInfiniteSearch = <Item>(
  input: UseInfiniteSearchInput<Item>,
): UseInfiniteSearchOutput<Item> => {
  const { queryKey, queryPage, isEnabled } = input

  const [searchValue, setSearchValue] = useState("")
  const { value: debouncedSearchValue } = useDebounce({ value: searchValue })

  const {
    data: pagesData,
    isLoading,
    isError,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
  } = useInfiniteQuery({
    queryKey: [...queryKey, "page", debouncedSearchValue],
    queryFn: async ({ pageParam, signal }) => {
      return await queryPage({ searchValue: debouncedSearchValue, page: pageParam, signal })
    },
    initialPageParam: 1,
    getNextPageParam: (lastPage, _allPages, lastPageParam) => {
      const totalPages = Math.ceil(lastPage.totalItems / lastPage.perPage)
      if (lastPageParam >= totalPages) {
        return undefined
      }
      return lastPageParam + 1
    },
    enabled: isEnabled,
    staleTime: INFINITE_SEARCH_STALE_TIME,
  })

  const isSearchPending = searchValue !== debouncedSearchValue

  const items = useMemo(() => {
    const loadedPages = isSearchPending ? [] : (pagesData?.pages ?? [])
    return loadedPages.flatMap((page) => {
      return page.items
    })
  }, [isSearchPending, pagesData])

  const search = useMemo((): ComboboxSearch => {
    return {
      value: searchValue,
      onChange: setSearchValue,
      isLoading: isLoading || isSearchPending,
      isError,
      hasMore: hasNextPage,
      isLoadingMore: isFetchingNextPage,
      onLoadMore: () => {
        void fetchNextPage()
      },
    }
  }, [
    searchValue,
    isLoading,
    isSearchPending,
    isError,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
  ])

  return { items, search }
}
