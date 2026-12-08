import { TIMEZONES } from "@repo/models/I18n"
import assert from "node:assert/strict"
import { describe, it } from "bun:test"
import {
  listDatabaseTimezonesTest,
  TIMEZONE_DECISION_RECORD_PATH,
} from "../../_test/timezoneUtils.ts"

const quoteTimezones = (timezones: readonly string[]): string => {
  return timezones
    .map((timezone) => {
      return `"${timezone}"`
    })
    .join(", ")
}

describe("database timezones", () => {
  it("should know every timezone the API lists", async () => {
    // Arrange - Given
    const input = TIMEZONES

    // Act - When
    const databaseTimezones = new Set(await listDatabaseTimezonesTest())
    const output = input.filter((timezone) => {
      return !databaseTimezones.has(timezone)
    })

    // Assert - Then
    const expected: string[] = []
    assert.deepStrictEqual(
      output,
      expected,
      `The API lists timezones the database does not know: ${quoteTimezones(output)}. See "${TIMEZONE_DECISION_RECORD_PATH}".`,
    )
  })
})
