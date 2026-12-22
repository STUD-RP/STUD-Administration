import assert from "node:assert/strict"
import { describe, it } from "bun:test"
import { getIsV1Path } from "../configuration.ts"

describe("configuration", () => {
  describe("getIsV1Path", () => {
    for (const [input, expected] of [
      ["/v1", true],
      ["/v1/associations", true],
      ["//v1/associations", true],
      ["/v10/associations", false],
      ["/associations/v1", false],
      ["/", false],
    ] as const) {
      it(`should return ${expected} for "${input}"`, () => {
        // Arrange - Given
        const path = input

        // Act - When
        const output = getIsV1Path(path)

        // Assert - Then
        assert.strictEqual(output, expected)
      })
    }
  })
})
