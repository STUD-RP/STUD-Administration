import assert from "node:assert/strict"
import { describe, it } from "bun:test"
import { parseSearchParams, stringifySearchParams } from "../url.ts"

describe("url", () => {
  describe("stringifySearchParams", () => {
    it("should write a list as its key repeated once per value", () => {
      // Arrange - Given
      const input = { status: ["ACCEPTED", "DELIVERED"] }

      // Act - When
      const output = stringifySearchParams(input)

      // Assert - Then
      const expected = "?status=ACCEPTED&status=DELIVERED"
      assert.strictEqual(output, expected)
    })

    it("should write strings, numbers and booleans as plain text", () => {
      // Arrange - Given
      const input = { query: "123", page: 2, addAccount: true }

      // Act - When
      const output = stringifySearchParams(input)

      // Assert - Then
      const expected = "?query=123&page=2&addAccount=true"
      assert.strictEqual(output, expected)
    })

    it("should write null as an empty value and leave out undefined", () => {
      // Arrange - Given
      const input = { groupBy: null, query: undefined }

      // Act - When
      const output = stringifySearchParams(input)

      // Assert - Then
      const expected = "?groupBy="
      assert.strictEqual(output, expected)
    })

    it("should leave out an empty list", () => {
      // Arrange - Given
      const input = { status: [] }

      // Act - When
      const output = stringifySearchParams(input)

      // Assert - Then
      const expected = ""
      assert.strictEqual(output, expected)
    })

    it("should return an empty string when the search is empty", () => {
      // Arrange - Given
      const input = {}

      // Act - When
      const output = stringifySearchParams(input)

      // Assert - Then
      const expected = ""
      assert.strictEqual(output, expected)
    })

    it("should encode the reserved characters of a value", () => {
      // Arrange - Given
      const input = { query: "hello world, 100% & co" }

      // Act - When
      const output = stringifySearchParams(input)

      // Assert - Then
      const expected = "?query=hello+world%2C+100%25+%26+co"
      assert.strictEqual(output, expected)
    })

    it("should write a parsed query string in its standard encoding, so the same URL always reads the same way", () => {
      // Arrange - Given
      const input = "?status=ACCEPTED&status=DELIVERED&query=a,b c&page=2"

      // Act - When
      const output = stringifySearchParams(parseSearchParams(input))

      // Assert - Then
      const expected = `?${new URLSearchParams(input).toString()}`
      assert.strictEqual(output, expected)
    })
  })

  describe("parseSearchParams", () => {
    it("should read a repeated key as a list", () => {
      // Arrange - Given
      const input = "?status=ACCEPTED&status=DELIVERED"

      // Act - When
      const output = parseSearchParams(input)

      // Assert - Then
      const expected = { status: ["ACCEPTED", "DELIVERED"] }
      assert.deepStrictEqual(output, expected)
    })

    it("should keep every value of a key repeated more than twice, in order", () => {
      // Arrange - Given
      const input = "?status=DELIVERED&page=2&status=ACCEPTED&status=DELIVERED"

      // Act - When
      const output = parseSearchParams(input)

      // Assert - Then
      const expected = { status: ["DELIVERED", "ACCEPTED", "DELIVERED"], page: "2" }
      assert.deepStrictEqual(output, expected)
    })

    it("should read a single key as a string", () => {
      // Arrange - Given
      const input = "?status=ACCEPTED"

      // Act - When
      const output = parseSearchParams(input)

      // Assert - Then
      const expected = { status: "ACCEPTED" }
      assert.deepStrictEqual(output, expected)
    })

    it("should keep every value as text, even when it looks like a number, a boolean or null", () => {
      // Arrange - Given
      const input = "?discordUserId=1288474651265974382&addAccount=true&query=null&page=2"

      // Act - When
      const output = parseSearchParams(input)

      // Assert - Then
      const expected = {
        discordUserId: "1288474651265974382",
        addAccount: "true",
        query: "null",
        page: "2",
      }
      assert.deepStrictEqual(output, expected)
    })

    it("should read an empty value as an empty string", () => {
      // Arrange - Given
      const input = "?groupBy="

      // Act - When
      const output = parseSearchParams(input)

      // Assert - Then
      const expected = { groupBy: "" }
      assert.deepStrictEqual(output, expected)
    })

    it("should decode the reserved characters of a value", () => {
      // Arrange - Given
      const input = "?query=hello+world%2C+100%25+%26+co"

      // Act - When
      const output = parseSearchParams(input)

      // Assert - Then
      const expected = { query: "hello world, 100% & co" }
      assert.deepStrictEqual(output, expected)
    })

    it('should keep "__proto__" as a plain key', () => {
      // Arrange - Given
      const input = "?__proto__=a&__proto__=b"

      // Act - When
      const output = parseSearchParams(input)

      // Assert - Then
      const expected = ["a", "b"]
      assert.strictEqual(Object.getPrototypeOf(output), Object.prototype)
      assert.deepStrictEqual(Object.getOwnPropertyDescriptor(output, "__proto__")?.value, expected)
    })

    it("should return an empty object when the query string is empty", () => {
      // Arrange - Given
      const input = ""

      // Act - When
      const output = parseSearchParams(input)

      // Assert - Then
      const expected = {}
      assert.deepStrictEqual(output, expected)
    })
  })
})
