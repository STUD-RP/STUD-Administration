import { noop } from "@repo/utils/function"
import { useCallback, useMemo, useState, useSyncExternalStore } from "react"
import type * as z from "zod"
import {
  getSubscribeToLocalStorage,
  parseLocalStorageEntry,
  removeLocalStorageItem,
  writeLocalStorageItem,
} from "./localStorage.ts"

const subscribeToNothing = (): (() => void) => {
  return noop
}

const getServerSnapshot = (): string | null => {
  return null
}

export interface UseLocalStorageInput<T> {
  key: string | null
  initialValue: T

  /**
   * A persisted value that does not match falls back to `initialValue`, e.g. one written under the same `version` by a tab still running the previous deploy.
   */
  schemaZod: z.ZodType<T>

  /**
   * Bump to discard every persisted value written by an older version, for when the
   * shape of `T` changes in a way that stored values cannot be migrated to.
   */
  version?: number

  /**
   * Reconciles a persisted value with the current `initialValue`, e.g. to drop keys
   * that no longer exist and add the ones introduced since the value was persisted.
   */
  migrate?: (persistedValue: T, initialValue: T) => T
}

export interface UseLocalStorageOutput<T> {
  value: T
  setValue: (value: React.SetStateAction<T>) => void
  clear: () => void
}

/**
 * Persists a value in `localStorage`, kept in sync across hooks and browser tabs. A `null` key keeps the value in memory only.
 *
 * The server render and the first client render always return `initialValue`, so the
 * markup matches until hydration completes, then the persisted value is applied.
 *
 * Setting the value back to `initialValue` removes the entry, so storage only holds what differs from the default.
 */
export const useLocalStorage = <T>(input: UseLocalStorageInput<T>): UseLocalStorageOutput<T> => {
  const { key, initialValue, schemaZod, version, migrate } = input

  const [memoryValue, setMemoryValue] = useState(initialValue)

  const getSnapshot = useCallback((): string | null => {
    return key == null ? null : window.localStorage.getItem(key)
  }, [key])

  const subscribeToLocalStorage = useMemo(() => {
    if (key == null) {
      return subscribeToNothing
    }
    return getSubscribeToLocalStorage((storageKey) => {
      return storageKey === key
    })
  }, [key])

  const storedValue = useSyncExternalStore(subscribeToLocalStorage, getSnapshot, getServerSnapshot)

  /**
   * Turns a serialized entry into a usable value, applying `migrate` so a value persisted
   * before `T` changed is reconciled with the current `initialValue`.
   *
   * Shared by the read and the write path: an update computed from the previous value must start from the same migrated shape the consumer rendered, otherwise it would write back the stale keys the read path had dropped.
   */
  const parseValue = useCallback(
    (serializedEntry: string | null): T => {
      const persistedEntry = parseLocalStorageEntry({ serializedEntry, version })
      if (persistedEntry == null) {
        return initialValue
      }
      const persistedValueParsed = schemaZod.safeParse(persistedEntry.data)
      if (!persistedValueParsed.success) {
        return initialValue
      }
      if (migrate == null) {
        return persistedValueParsed.data
      }
      return migrate(persistedValueParsed.data, initialValue)
    },
    [initialValue, schemaZod, migrate, version],
  )

  /**
   * Memoised on the serialized entry so parsing and migrating only run when the stored value actually changes, and so `value` keeps a stable identity across renders - consumers derive memoised state from it.
   */
  const persistedValue = useMemo((): T => {
    return parseValue(storedValue)
  }, [parseValue, storedValue])

  const setValue = useCallback(
    (action: React.SetStateAction<T>): void => {
      if (key == null) {
        setMemoryValue(action)
        return
      }
      const nextValue =
        typeof action === "function"
          ? (action as (previousValue: T) => T)(parseValue(window.localStorage.getItem(key)))
          : action

      if (JSON.stringify(nextValue) === JSON.stringify(initialValue)) {
        removeLocalStorageItem(key)
      } else {
        writeLocalStorageItem({ key, value: nextValue, version })
      }
    },
    [key, parseValue, version, initialValue],
  )

  const clear = useCallback((): void => {
    setValue(initialValue)
  }, [setValue, initialValue])

  return { value: key == null ? memoryValue : persistedValue, setValue, clear }
}
