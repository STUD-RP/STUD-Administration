import { afterEach, describe, expect, it } from "vitest"
import {
  parseLocalStorageEntry,
  removeLocalStorageItem,
  writeLocalStorageItem,
} from "./localStorage.ts"

const KEY = "test.localStorage"

describe("Hook/localStorage", () => {
  afterEach(() => {
    window.localStorage.removeItem(KEY)
  })

  describe("parseLocalStorageEntry", () => {
    it("should return nothing when no entry is stored", () => {
      // Arrange - Given
      const input = { serializedEntry: null }

      // Act - When
      const output = parseLocalStorageEntry(input)

      // Assert - Then
      const expected = null
      expect(output).toBe(expected)
    })

    it("should return nothing when the entry is corrupted", () => {
      // Arrange - Given
      const input = { serializedEntry: "not-json" }

      // Act - When
      const output = parseLocalStorageEntry(input)

      // Assert - Then
      const expected = null
      expect(output).toBe(expected)
    })

    it("should return nothing when the entry was written by another version", () => {
      // Arrange - Given
      const input = { serializedEntry: JSON.stringify({ version: 1, data: "value" }), version: 2 }

      // Act - When
      const output = parseLocalStorageEntry(input)

      // Assert - Then
      const expected = null
      expect(output).toBe(expected)
    })

    it("should return the data of an entry of the same version, even when the data is null", () => {
      // Arrange - Given
      const input = { serializedEntry: JSON.stringify({ version: 2, data: null }), version: 2 }

      // Act - When
      const output = parseLocalStorageEntry(input)

      // Assert - Then
      const expected = { data: null }
      expect(output).toEqual(expected)
    })
  })

  describe("writeLocalStorageItem", () => {
    it("should store the value next to its version", () => {
      // Arrange - Given
      const input = { key: KEY, value: { groupBy: "email" }, version: 3 }

      // Act - When
      writeLocalStorageItem(input)
      const output: unknown = JSON.parse(window.localStorage.getItem(KEY) ?? "null")

      // Assert - Then
      const expected = { version: 3, data: { groupBy: "email" } }
      expect(output).toEqual(expected)
    })

    it("should tell the current tab that the key changed", () => {
      // Arrange - Given
      const input = { key: KEY, value: "value" }
      const changedKeys: Array<string | null> = []
      const handleStorage = (event: StorageEvent): void => {
        changedKeys.push(event.key)
      }
      window.addEventListener("storage", handleStorage)

      // Act - When
      writeLocalStorageItem(input)
      window.removeEventListener("storage", handleStorage)
      const output = changedKeys

      // Assert - Then
      const expected = [KEY]
      expect(output).toEqual(expected)
    })
  })

  describe("removeLocalStorageItem", () => {
    it("should remove the entry and tell the current tab that the key changed", () => {
      // Arrange - Given
      const input = KEY
      writeLocalStorageItem({ key: KEY, value: "value" })
      const changedKeys: Array<string | null> = []
      const handleStorage = (event: StorageEvent): void => {
        changedKeys.push(event.key)
      }
      window.addEventListener("storage", handleStorage)

      // Act - When
      removeLocalStorageItem(input)
      window.removeEventListener("storage", handleStorage)
      const output = { entry: window.localStorage.getItem(KEY), changedKeys }

      // Assert - Then
      const expected = { entry: null, changedKeys: [KEY] }
      expect(output).toEqual(expected)
    })
  })
})
