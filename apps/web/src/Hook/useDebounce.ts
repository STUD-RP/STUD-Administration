import { useCallback, useEffect, useState } from "react"

export interface UseDebounceInput<T> {
  /**
   * The value to debounce.
   */
  value: T

  /**
   * The delay in milliseconds.
   */
  delayMs?: number
}

interface UseDebounceOutput<T> {
  /**
   * The debounced value.
   */
  value: T

  /**
   * Flush the debounced value to immediately update it to the latest value.
   */
  flush: () => void
}

export const useDebounce = <T>(input: UseDebounceInput<T>): UseDebounceOutput<T> => {
  const { value, delayMs = 500 } = input

  const [debouncedValue, setDebouncedValue] = useState(value)

  useEffect(() => {
    const handler = setTimeout(() => {
      return setDebouncedValue(value)
    }, delayMs)

    return () => {
      return clearTimeout(handler)
    }
  }, [value, delayMs])

  const flush = useCallback(() => {
    setDebouncedValue(value)
  }, [value])

  return {
    value: debouncedValue,
    flush,
  }
}
