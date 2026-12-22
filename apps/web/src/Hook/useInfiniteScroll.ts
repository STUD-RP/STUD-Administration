import { useCallback, useRef } from "react"

export interface UseInfiniteScrollInput {
  hasMore: boolean
  isLoading: boolean
  onLoadMore: () => void
  root?: Element | null
}

export interface UseInfiniteScrollOutput {
  sentinelRef: (node: HTMLElement | null) => void
}

export const useInfiniteScroll = (input: UseInfiniteScrollInput): UseInfiniteScrollOutput => {
  const { hasMore, isLoading, onLoadMore, root = null } = input

  const observerRef = useRef<IntersectionObserver | null>(null)

  const sentinelRef = useCallback(
    (node: HTMLElement | null) => {
      if (observerRef.current != null) {
        observerRef.current.disconnect()
        observerRef.current = null
      }

      if (node == null) {
        return
      }

      observerRef.current = new IntersectionObserver(
        (entries) => {
          const entry = entries[0]
          if (entry != null && entry.isIntersecting && hasMore && !isLoading) {
            onLoadMore()
          }
        },
        { root },
      )
      observerRef.current.observe(node)
    },
    [hasMore, isLoading, onLoadMore, root],
  )

  return { sentinelRef }
}
