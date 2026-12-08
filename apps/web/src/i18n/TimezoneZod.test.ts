import { TimezoneZod } from "@repo/models/I18n"
import { describe, expect, it } from "vitest"

describe("TimezoneZod in the browser", () => {
  it("should accept both the current and the legacy name of a renamed timezone, as the API does", () => {
    // Arrange - Given
    const input = [
      "Asia/Kolkata",
      "Asia/Calcutta",
      "Europe/Kyiv",
      "Europe/Kiev",
      "Asia/Ho_Chi_Minh",
      "Asia/Saigon",
    ]

    // Act - When
    const output = input.map((timezone) => {
      return TimezoneZod.safeParse(timezone).success
    })

    // Assert - Then
    const expected = [true, true, true, true, true, true]
    expect(output).toEqual(expected)
  })
})
