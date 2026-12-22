import { describe, expect, it } from "vitest"
import type { SearchGroup } from "./Search.ts"
import {
  SEARCH_COLUMN_TRUNCATED_WIDTH_MIN_PIXELS,
  getSearchColumnAutoWidth,
  getSearchColumnOrderMoved,
  getSearchGroupKey,
  getSearchGroupValue,
  getSearchGroups,
} from "./Search.ts"

const TIME_ZONE = "Asia/Taipei"

interface TestRow {
  id: string
  gender: unknown
}

const getGroups = (rows: TestRow[]): Array<SearchGroup<TestRow, null>> => {
  return getSearchGroups<TestRow, null>({
    rows,
    timeZone: TIME_ZONE,
    getGroupValue: (row) => {
      return row.gender
    },
    getGroupCell: () => {
      return null
    },
  })
}

const getRowIds = (rows: TestRow[]): string[] => {
  return rows.map((row) => {
    return row.id
  })
}

describe("DataDisplay/Search", () => {
  describe("getSearchGroupValue", () => {
    it("should keep a string value", () => {
      // Arrange - Given
      const input = "woman"

      // Act - When
      const output = getSearchGroupValue(input)

      // Assert - Then
      const expected = "woman"
      expect(output).toBe(expected)
    })

    it("should keep a number value", () => {
      // Arrange - Given
      const input = 42

      // Act - When
      const output = getSearchGroupValue(input)

      // Assert - Then
      const expected = 42
      expect(output).toBe(expected)
    })

    it("should keep a boolean value", () => {
      // Arrange - Given
      const input = false

      // Act - When
      const output = getSearchGroupValue(input)

      // Assert - Then
      const expected = false
      expect(output).toBe(expected)
    })

    it("should keep a date value", () => {
      // Arrange - Given
      const input = new Date("2026-09-24T09:00:00.000Z")

      // Act - When
      const output = getSearchGroupValue(input)

      // Assert - Then
      const expected = input
      expect(output).toBe(expected)
    })

    it("should treat an invalid date value as absent", () => {
      // Arrange - Given
      const input = new Date("invalid")

      // Act - When
      const output = getSearchGroupValue(input)

      // Assert - Then
      const expected = null
      expect(output).toBe(expected)
    })

    it("should treat an object value as absent", () => {
      // Arrange - Given
      const input = { label: "Woman" }

      // Act - When
      const output = getSearchGroupValue(input)

      // Assert - Then
      const expected = null
      expect(output).toBe(expected)
    })

    it("should treat an undefined value as absent", () => {
      // Arrange - Given
      const input = undefined

      // Act - When
      const output = getSearchGroupValue(input)

      // Assert - Then
      const expected = null
      expect(output).toBe(expected)
    })

    it("should treat a null value as absent", () => {
      // Arrange - Given
      const input = null

      // Act - When
      const output = getSearchGroupValue(input)

      // Assert - Then
      const expected = null
      expect(output).toBe(expected)
    })
  })

  describe("getSearchGroupKey", () => {
    it("should not collide an empty string with an absent value", () => {
      // Arrange - Given
      const emptyStringInput = ""
      const absentInput = null

      // Act - When
      const emptyStringOutput = getSearchGroupKey(emptyStringInput, TIME_ZONE)
      const absentOutput = getSearchGroupKey(absentInput, TIME_ZONE)

      // Assert - Then
      expect(emptyStringOutput).not.toBe(absentOutput)
    })

    it("should not collide a number with the same value as a string", () => {
      // Arrange - Given
      const numberInput = 1
      const stringInput = "1"

      // Act - When
      const numberOutput = getSearchGroupKey(numberInput, TIME_ZONE)
      const stringOutput = getSearchGroupKey(stringInput, TIME_ZONE)

      // Assert - Then
      expect(numberOutput).not.toBe(stringOutput)
    })

    it("should not collide a boolean with the same value as a string", () => {
      // Arrange - Given
      const booleanInput = true
      const stringInput = "true"

      // Act - When
      const booleanOutput = getSearchGroupKey(booleanInput, TIME_ZONE)
      const stringOutput = getSearchGroupKey(stringInput, TIME_ZONE)

      // Assert - Then
      expect(booleanOutput).not.toBe(stringOutput)
    })

    it("should share a key between dates on the same calendar day of the time zone", () => {
      // Arrange - Given
      const morningInput = new Date("2026-09-23T16:00:00.000Z")
      const eveningInput = new Date("2026-09-24T15:59:00.000Z")

      // Act - When
      const morningOutput = getSearchGroupKey(morningInput, TIME_ZONE)
      const eveningOutput = getSearchGroupKey(eveningInput, TIME_ZONE)

      // Assert - Then
      const expected = "date:2026-09-24"
      expect(morningOutput).toBe(expected)
      expect(eveningOutput).toBe(expected)
    })

    it("should split dates on the same UTC day falling on different calendar days of the time zone", () => {
      // Arrange - Given
      const beforeMidnightInput = new Date("2026-09-24T15:59:00.000Z")
      const afterMidnightInput = new Date("2026-09-24T16:00:00.000Z")

      // Act - When
      const beforeMidnightOutput = getSearchGroupKey(beforeMidnightInput, TIME_ZONE)
      const afterMidnightOutput = getSearchGroupKey(afterMidnightInput, TIME_ZONE)

      // Assert - Then
      expect(beforeMidnightOutput).not.toBe(afterMidnightOutput)
    })
  })

  describe("getSearchGroups", () => {
    it("should return no group when there is no row", () => {
      // Arrange - Given
      const rows: TestRow[] = []

      // Act - When
      const groups = getGroups(rows)

      // Assert - Then
      const expected: Array<SearchGroup<TestRow, null>> = []
      expect(groups).toEqual(expected)
    })

    it("should merge non-adjacent rows sharing a value into a single group", () => {
      // Arrange - Given
      const rows: TestRow[] = [
        { id: "1", gender: "woman" },
        { id: "2", gender: "man" },
        { id: "3", gender: "woman" },
      ]

      // Act - When
      const groups = getGroups(rows)

      // Assert - Then
      const expectedGroupsLength = 2
      const expectedFirstGroupValue = "woman"
      const expectedFirstGroupRowIds = ["1", "3"]
      const expectedSecondGroupRowIds = ["2"]
      expect(groups).toHaveLength(expectedGroupsLength)
      expect(groups[0]?.value).toBe(expectedFirstGroupValue)
      expect(getRowIds(groups[0]?.rows ?? [])).toEqual(expectedFirstGroupRowIds)
      expect(getRowIds(groups[1]?.rows ?? [])).toEqual(expectedSecondGroupRowIds)
    })

    it("should keep the order of the first row of each group", () => {
      // Arrange - Given
      const rows: TestRow[] = [
        { id: "1", gender: "man" },
        { id: "2", gender: "woman" },
      ]

      // Act - When
      const groups = getGroups(rows)

      // Assert - Then
      const groupValues = groups.map((group) => {
        return group.value
      })
      const expected = ["man", "woman"]
      expect(groupValues).toEqual(expected)
    })

    it("should group the rows whose value is not set together", () => {
      // Arrange - Given
      const rows: TestRow[] = [
        { id: "1", gender: null },
        { id: "2", gender: "woman" },
        { id: "3", gender: undefined },
      ]

      // Act - When
      const groups = getGroups(rows)

      // Assert - Then
      const emptyGroup = groups.find((group) => {
        return group.value == null
      })
      const expected = ["1", "3"]
      expect(getRowIds(emptyGroup?.rows ?? [])).toEqual(expected)
    })

    it("should not merge an empty string with an absent value", () => {
      // Arrange - Given
      const rows: TestRow[] = [
        { id: "1", gender: "" },
        { id: "2", gender: null },
      ]

      // Act - When
      const groups = getGroups(rows)

      // Assert - Then
      const expected = 2
      expect(groups).toHaveLength(expected)
    })

    it("should keep a cell of the group, to render its header", () => {
      // Arrange - Given
      const rows: TestRow[] = [{ id: "1", gender: "woman" }]

      // Act - When
      const groups = getSearchGroups<TestRow, string>({
        rows,
        timeZone: TIME_ZONE,
        getGroupValue: (row) => {
          return row.gender
        },
        getGroupCell: (row) => {
          return `cell-${row.id}`
        },
      })

      // Assert - Then
      const expected = "cell-1"
      expect(groups[0]?.cell).toBe(expected)
    })
  })

  describe("getSearchColumnAutoWidth", () => {
    it("should fit the column to most cells when a single cell is much longer", () => {
      // Arrange - Given
      const input = {
        headerWidth: 60,
        cellWidths: [200, 200, 200, 200, 200, 200, 200, 200, 200, 500],
      }

      // Act - When
      const output = getSearchColumnAutoWidth(input)

      // Assert - Then
      const expected = 200
      expect(output).toStrictEqual(expected)
    })

    it("should keep the natural width when the longest cell is only slightly longer than most cells", () => {
      // Arrange - Given
      const input = {
        headerWidth: 60,
        cellWidths: [200, 200, 200, 200, 200, 200, 200, 200, 200, 240],
      }

      // Act - When
      const output = getSearchColumnAutoWidth(input)

      // Assert - Then
      const expected = undefined
      expect(output).toStrictEqual(expected)
    })

    it("should keep the natural width of a narrow column, even when a single cell is much longer", () => {
      // Arrange - Given
      const widthMax = SEARCH_COLUMN_TRUNCATED_WIDTH_MIN_PIXELS
      const input = {
        headerWidth: 0,
        cellWidths: [...Array.from<number>({ length: 9 }).fill(widthMax / 2), widthMax],
      }

      // Act - When
      const output = getSearchColumnAutoWidth(input)

      // Assert - Then
      const expected = undefined
      expect(output).toStrictEqual(expected)
    })

    it("should keep the natural width when most cells are long", () => {
      // Arrange - Given
      const input = {
        headerWidth: 60,
        cellWidths: [100, 500, 500, 500, 500, 500, 500, 500, 500, 500],
      }

      // Act - When
      const output = getSearchColumnAutoWidth(input)

      // Assert - Then
      const expected = undefined
      expect(output).toStrictEqual(expected)
    })

    it("should never fit the column narrower than its header", () => {
      // Arrange - Given
      const input = {
        headerWidth: 300,
        cellWidths: [200, 200, 200, 200, 200, 200, 200, 200, 200, 500],
      }

      // Act - When
      const output = getSearchColumnAutoWidth(input)

      // Assert - Then
      const expected = 300
      expect(output).toStrictEqual(expected)
    })

    it("should keep the natural width when the header is the widest", () => {
      // Arrange - Given
      const input = {
        headerWidth: 600,
        cellWidths: [200, 200, 200, 200, 200, 200, 200, 200, 200, 500],
      }

      // Act - When
      const output = getSearchColumnAutoWidth(input)

      // Assert - Then
      const expected = undefined
      expect(output).toStrictEqual(expected)
    })

    it("should keep the natural width when the column has no cell", () => {
      // Arrange - Given
      const input = { headerWidth: 60, cellWidths: [] }

      // Act - When
      const output = getSearchColumnAutoWidth(input)

      // Assert - Then
      const expected = undefined
      expect(output).toStrictEqual(expected)
    })
  })

  describe("getSearchColumnOrderMoved", () => {
    it.each([
      ["right", { columnId: "name", targetColumnId: "role" }, ["email", "role", "name", "city"]],
      ["left", { columnId: "city", targetColumnId: "email" }, ["name", "city", "email", "role"]],
    ])(
      "should move a column %s to the slot of the target one, shifting the columns in between",
      (_, move, expected) => {
        // Arrange - Given
        const input = { columnOrder: ["name", "email", "role", "city"], ...move }

        // Act - When
        const output = getSearchColumnOrderMoved(input)

        // Assert - Then
        expect(output).toStrictEqual(expected)
      },
    )

    it.each([
      ["the target column is unknown", { columnId: "name", targetColumnId: "unknown" }],
      ["a column is dropped on itself", { columnId: "email", targetColumnId: "email" }],
    ])("should keep the order when %s", (_, move) => {
      // Arrange - Given
      const input = { columnOrder: ["name", "email"], ...move }

      // Act - When
      const output = getSearchColumnOrderMoved(input)

      // Assert - Then
      const expected = input.columnOrder
      expect(output).toBe(expected)
    })
  })
})
