const LOCAL_STORAGE_VERSION_DEFAULT = 1

interface LocalStorageEntry<Value> {
  version: number
  data: Value
}

const getIsLocalStorageAvailable = (): boolean => {
  return typeof window !== "undefined" && window.localStorage !== undefined
}

export const dispatchLocalStorageEvent = (key: string, newValue: string | null): void => {
  if (typeof window === "undefined") {
    return
  }
  window.dispatchEvent(new StorageEvent("storage", { key, newValue }))
}

export const getSubscribeToLocalStorage = (matchesKey: (key: string) => boolean) => {
  return (onStoreChange: (changedKey: string | null) => void): (() => void) => {
    const handleStorage = (event: StorageEvent): void => {
      if (event.key == null || matchesKey(event.key)) {
        onStoreChange(event.key)
      }
    }
    window.addEventListener("storage", handleStorage)
    return () => {
      window.removeEventListener("storage", handleStorage)
    }
  }
}

interface ParseLocalStorageEntryInput {
  serializedEntry: string | null
  version?: number
}

/**
 * Returns `null` when nothing usable is stored, so callers can tell an absent/corrupted/outdated entry apart from a legitimately persisted value.
 */
export const parseLocalStorageEntry = (
  input: ParseLocalStorageEntryInput,
): { data: unknown } | null => {
  const { serializedEntry, version = LOCAL_STORAGE_VERSION_DEFAULT } = input
  if (serializedEntry == null) {
    return null
  }
  try {
    const entry = JSON.parse(serializedEntry) as LocalStorageEntry<unknown>
    if (entry.version !== version) {
      return null
    }
    return { data: entry.data }
  } catch {
    return null
  }
}

interface WriteLocalStorageItemInput<Value> {
  key: string
  value: Value
  version?: number
}

export const writeLocalStorageItem = <Value>(input: WriteLocalStorageItemInput<Value>): void => {
  const { key, value, version = LOCAL_STORAGE_VERSION_DEFAULT } = input
  if (!getIsLocalStorageAvailable()) {
    return
  }
  const entry: LocalStorageEntry<Value> = { version, data: value }
  const serializedEntry = JSON.stringify(entry)
  window.localStorage.setItem(key, serializedEntry)
  dispatchLocalStorageEvent(key, serializedEntry)
}

export const removeLocalStorageItem = (key: string): void => {
  if (!getIsLocalStorageAvailable()) {
    return
  }
  window.localStorage.removeItem(key)
  dispatchLocalStorageEvent(key, null)
}
