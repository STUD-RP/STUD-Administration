import assert from "node:assert/strict"
import { describe, it } from "bun:test"
import {
  CallbackZodBasic,
  USER_NAME_MAX_LENGTH,
  UserCreateZodObject,
  UserSearchQueryZodObject,
  UserZod,
} from "../AuthUser.ts"
import { ASSOCIATION_CNAMUS_MOCK } from "../mock/Association.ts"

describe("AuthUser", () => {
  describe("CallbackZodBasic", () => {
    it("should accept a valid callback path", () => {
      // Arrange - Given
      const input = "/user/settings"

      // Act - When
      const output = CallbackZodBasic.safeParse(input)

      // Assert - Then
      const expected = true
      assert.strictEqual(output.success, expected)
    })

    it("should accept a root path", () => {
      // Arrange - Given
      const input = "/"

      // Act - When
      const output = CallbackZodBasic.safeParse(input)

      // Assert - Then
      const expected = true
      assert.strictEqual(output.success, expected)
    })

    it("should reject a path that does not start with /", () => {
      // Arrange - Given
      const input = "user/settings"

      // Act - When
      const output = CallbackZodBasic.safeParse(input)

      // Assert - Then
      const expected = false
      assert.strictEqual(output.success, expected)
    })

    it("should reject a path containing //", () => {
      // Arrange - Given
      const input = "/user//settings"

      // Act - When
      const output = CallbackZodBasic.safeParse(input)

      // Assert - Then
      const expected = false
      assert.strictEqual(output.success, expected)
    })

    it("should reject a path containing /../", () => {
      // Arrange - Given
      const input = "/user/../settings"

      // Act - When
      const output = CallbackZodBasic.safeParse(input)

      // Assert - Then
      const expected = false
      assert.strictEqual(output.success, expected)
    })

    it("should reject a path ending with /..", () => {
      // Arrange - Given
      const input = "/user/.."

      // Act - When
      const output = CallbackZodBasic.safeParse(input)

      // Assert - Then
      const expected = false
      assert.strictEqual(output.success, expected)
    })

    it("should reject an empty string", () => {
      // Arrange - Given
      const input = ""

      // Act - When
      const output = CallbackZodBasic.safeParse(input)

      // Assert - Then
      const expected = false
      assert.strictEqual(output.success, expected)
    })

    it("should reject a path that throws when parsed by URL constructor", () => {
      // Arrange - Given
      const input = "/\\"

      // Act - When
      const output = CallbackZodBasic.safeParse(input)

      // Assert - Then
      const expected = false
      assert.strictEqual(output.success, expected)
    })

    it("should reject a path containing a backslash (open redirect via WHATWG normalization)", () => {
      // Arrange - Given
      const input = "/\\evil.com"

      // Act - When
      const output = CallbackZodBasic.safeParse(input)

      // Assert - Then
      const expected = false
      assert.strictEqual(output.success, expected)
    })

    it("should reject a path containing percent-encoded slash", () => {
      // Arrange - Given
      const input = "/%2fevil.com"

      // Act - When
      const output = CallbackZodBasic.safeParse(input)

      // Assert - Then
      const expected = false
      assert.strictEqual(output.success, expected)
    })

    it("should reject a path containing percent-encoded backslash", () => {
      // Arrange - Given
      const input = "/%5cevil.com"

      // Act - When
      const output = CallbackZodBasic.safeParse(input)

      // Assert - Then
      const expected = false
      assert.strictEqual(output.success, expected)
    })

    it("should reject a path containing CR/LF", () => {
      // Arrange - Given
      const input = "/path\r\nSet-Cookie: x=y"

      // Act - When
      const output = CallbackZodBasic.safeParse(input)

      // Assert - Then
      const expected = false
      assert.strictEqual(output.success, expected)
    })
  })

  describe("UserZod.email", () => {
    it("should transform an empty string to null", () => {
      // Arrange - Given
      const input = ""

      // Act - When
      const output = UserZod.email.parse(input)

      // Assert - Then
      const expected = null
      assert.strictEqual(output, expected)
    })
  })

  describe("UserSearchQueryZodObject", () => {
    it("should read a cleared search the same as a missing one, so stripping the defaults leaves it out of the URL", () => {
      // Arrange - Given
      const input = { query: "", role: "", associationIds: "", createdAtFrom: "", groupBy: "" }

      // Act - When
      const output = UserSearchQueryZodObject.parse(input)

      // Assert - Then
      const expected = UserSearchQueryZodObject.parse({})
      assert.deepEqual(output, expected)
    })

    it("should fall back to the defaults when the page, the sort and a filter are invalid", () => {
      // Arrange - Given
      const input = { page: "abc", sortBy: "password", role: "owner" }

      // Act - When
      const output = UserSearchQueryZodObject.parse(input)

      // Assert - Then
      const expected = UserSearchQueryZodObject.parse({})
      assert.deepEqual(output, expected)
    })
  })

  describe("UserCreateZodObject", () => {
    const USER_CREATE = {
      email: "ines.durand@cnam.example",
      firstName: "Inès",
      lastName: "D'Arc-Durand 3e",
      associationIds: [ASSOCIATION_CNAMUS_MOCK.id],
    }

    it("should accept a person with an accent, a quote and a hyphen in their name", () => {
      // Arrange - Given
      const input = USER_CREATE

      // Act - When
      const output = UserCreateZodObject.safeParse(input).success

      // Assert - Then
      const expected = true
      assert.strictEqual(output, expected)
    })

    it.each([
      ["no email", { email: "" }],
      ["an empty first name", { firstName: " " }],
      ["a last name longer than the maximum", { lastName: "a".repeat(USER_NAME_MAX_LENGTH + 1) }],
      ["no association", { associationIds: [] }],
    ])("should reject a person with %s", (_reason, invalidFields) => {
      // Arrange - Given
      const input = { ...USER_CREATE, ...invalidFields }

      // Act - When
      const output = UserCreateZodObject.safeParse(input).success

      // Assert - Then
      const expected = false
      assert.strictEqual(output, expected)
    })

    it("should reject every character Keycloak prohibits in a name", () => {
      // Arrange - Given
      const input = Array.from('!"#$%&()*/:;<=>?[\\]^{|}~§\u0007\u0085')

      // Act - When
      const output = input.filter((character) => {
        return UserCreateZodObject.safeParse({ ...USER_CREATE, firstName: `A${character}b` })
          .success
      })

      // Assert - Then
      const expected: string[] = []
      assert.deepStrictEqual(output, expected)
    })
  })
})
