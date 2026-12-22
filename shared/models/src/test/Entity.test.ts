import assert from "node:assert/strict"
import { describe, it } from "bun:test"
import * as z from "zod"
import type { PaginationInput } from "../Entity.ts"
import {
  BooleanZod,
  CalendarDayZod,
  EMAIL_MAX_LENGTH,
  EmailZod,
  PAGINATION_PER_PAGE_DEFAULT,
  PAGINATION_PER_PAGE_MAX,
  PaginationInformationZod,
  PaginationInputZod,
  SearchQueryZod,
  TextZod,
  WEB_URL_MAX_LENGTH,
  WebURLZod,
  calculatePaginationOffset,
  calculateRowNumberFromIndex,
  getCalendarDayFilterZod,
  getDefaultCatchZod,
  getFilterArrayZod,
  getGroupByZod,
  getSortZod,
} from "../Entity.ts"

describe("Entity", () => {
  describe("TextZod", () => {
    for (const [description, input, expected] of [
      ["an ordinary text", "CNAMUS", true],
      ["a text on several lines", "CNAMUS\nStrasbourg", true],
      ["a text with a NUL character", "CNAMUS\0", false],
    ] as const) {
      it(`should ${expected ? "accept" : "refuse"} ${description}`, () => {
        // Arrange - Given
        const schema = TextZod

        // Act - When
        const output = schema.safeParse(input).success

        // Assert - Then
        assert.strictEqual(output, expected)
      })
    }
  })

  describe("BooleanZod", () => {
    it.each([
      [true, true],
      [false, false],
      ["true", true],
      ["false", false],
      ["yes", true],
      ["no", false],
      ["on", true],
      ["off", false],
      ["1", true],
      ["0", false],
      ["TRUE", true],
    ] as const)('should read "%s" as %s', (input, expected) => {
      // Act - When
      const output = BooleanZod.parse(input)

      // Assert - Then
      assert.strictEqual(output, expected)
    })

    it.each(["", "nope", 1, 0, null, undefined])('should refuse "%s"', (input) => {
      // Act - When
      const output = BooleanZod.safeParse(input).success

      // Assert - Then
      const expected = false
      assert.strictEqual(output, expected)
    })
  })

  describe("EmailZod", () => {
    it("should lowercase the email", () => {
      // Arrange - Given
      const input = "USER@Example.COM"

      // Act - When
      const output = EmailZod.parse(input)

      // Assert - Then
      const expected = "user@example.com"
      assert.strictEqual(output, expected)
    })

    it("should trim the spaces around the email", () => {
      // Arrange - Given
      const input = " user@example.com "

      // Act - When
      const output = EmailZod.parse(input)

      // Assert - Then
      const expected = "user@example.com"
      assert.strictEqual(output, expected)
    })

    it("should reject an email longer than the maximum length", () => {
      // Arrange - Given
      const domain = "@example.com"
      const localPart = "a".repeat(Math.max(0, EMAIL_MAX_LENGTH - domain.length + 1))
      const input = `${localPart}${domain}`

      // Act - When
      const output = EmailZod.safeParse(input)

      // Assert - Then
      const expected = false
      assert.strictEqual(output.success, expected)
    })

    it("should reject a value that is not a valid email", () => {
      // Arrange - Given
      const input = "not-an-email"

      // Act - When
      const output = EmailZod.safeParse(input)

      // Assert - Then
      const expected = false
      assert.strictEqual(output.success, expected)
    })
  })

  describe("WebURLZod", () => {
    it("should accept an https URL", () => {
      // Arrange - Given
      const input = "https://example.com"

      // Act - When
      const output = WebURLZod.safeParse(input)

      // Assert - Then
      const expected = true
      assert.strictEqual(output.success, expected)
    })

    it("should accept an http URL", () => {
      // Arrange - Given
      const input = "http://example.com"

      // Act - When
      const output = WebURLZod.safeParse(input)

      // Assert - Then
      const expected = true
      assert.strictEqual(output.success, expected)
    })

    it("should lowercase the protocol and hostname while keeping the path case", () => {
      // Arrange - Given
      const input = " HtTpS://Discord.GG/HqQnfmJS4w "

      // Act - When
      const output = WebURLZod.parse(input)

      // Assert - Then
      const expected = "https://discord.gg/HqQnfmJS4w"
      assert.strictEqual(output, expected)
    })

    it("should not add a trailing slash to a bare origin", () => {
      // Arrange - Given
      const input = "HTTPS://NOBSARK.COM"

      // Act - When
      const output = WebURLZod.parse(input)

      // Assert - Then
      const expected = "https://nobsark.com"
      assert.strictEqual(output, expected)
    })

    it("should keep a typed trailing slash", () => {
      // Arrange - Given
      const input = "https://arklight.gg/"

      // Act - When
      const output = WebURLZod.parse(input)

      // Assert - Then
      const expected = "https://arklight.gg/"
      assert.strictEqual(output, expected)
    })

    it("should reject an ftp URL", () => {
      // Arrange - Given
      const input = "ftp://example.com"

      // Act - When
      const output = WebURLZod.safeParse(input)

      // Assert - Then
      const expected = false
      assert.strictEqual(output.success, expected)
    })

    it("should reject a non-URL string", () => {
      // Arrange - Given
      const input = "not-a-url"

      // Act - When
      const output = WebURLZod.safeParse(input)

      // Assert - Then
      const expected = false
      assert.strictEqual(output.success, expected)
    })

    it("should accept a URL at the maximum length", () => {
      // Arrange - Given
      const prefix = "https://example.com/"
      const input = prefix + "a".repeat(Math.max(0, WEB_URL_MAX_LENGTH - prefix.length))

      // Act - When
      const output = WebURLZod.safeParse(input)

      // Assert - Then
      const expected = true
      assert.strictEqual(output.success, expected)
    })

    it("should reject a URL longer than the maximum length", () => {
      // Arrange - Given
      const prefix = "https://example.com/"
      const input = prefix + "a".repeat(Math.max(0, WEB_URL_MAX_LENGTH - prefix.length + 1))

      // Act - When
      const output = WebURLZod.safeParse(input)

      // Assert - Then
      const expected = false
      assert.strictEqual(output.success, expected)
    })
  })

  describe("calculatePaginationOffset", () => {
    it("should skip the items of the previous pages", () => {
      // Arrange - Given
      const input: PaginationInput = { page: 5, perPage: 10 }

      // Act - When
      const output = calculatePaginationOffset(input)

      // Assert - Then
      const expected = 40
      assert.strictEqual(output, expected)
    })
  })

  describe("calculateRowNumberFromIndex", () => {
    it.each([
      [{ index: 0, page: 1, itemsPerPage: 10 }, 1],
      [{ index: 9, page: 1, itemsPerPage: 10 }, 10],
      [{ index: 0, page: 2, itemsPerPage: 10 }, 11],
      [{ index: 9, page: 2, itemsPerPage: 10 }, 20],
      [{ index: 0, page: 5, itemsPerPage: 10 }, 41],
    ] as const)("should number the row %o as %i across the pages", (input, expected) => {
      // Act - When
      const output = calculateRowNumberFromIndex(input)

      // Assert - Then
      assert.strictEqual(output, expected)
    })
  })

  describe("SearchQueryZod", () => {
    it("should read an empty string as no query", () => {
      // Arrange - Given
      const input = ""

      // Act - When
      const output = SearchQueryZod.parse(input)

      // Assert - Then
      const expected = null
      assert.strictEqual(output, expected)
    })

    it("should trim a search query", () => {
      // Arrange - Given
      const input = "  hello "

      // Act - When
      const output = SearchQueryZod.parse(input)

      // Assert - Then
      const expected = "hello"
      assert.strictEqual(output, expected)
    })
  })

  describe("CalendarDayZod", () => {
    it("should accept an existing day", () => {
      // Arrange - Given
      const input = "2026-02-28"

      // Act - When
      const output = CalendarDayZod.parse(input)

      // Assert - Then
      const expected = "2026-02-28"
      assert.strictEqual(output, expected)
    })

    it("should reject a day that does not exist", () => {
      // Arrange - Given
      const input = "2026-02-30"

      // Act - When
      const output = CalendarDayZod.safeParse(input).success

      // Assert - Then
      const expected = false
      assert.strictEqual(output, expected)
    })
  })

  describe("PaginationInputZod.page", () => {
    it("should reject a page before the first one", () => {
      // Arrange - Given
      const input = 0

      // Act - When
      const output = PaginationInputZod.page.safeParse(input).success

      // Assert - Then
      const expected = false
      assert.strictEqual(output, expected)
    })

    it("should default to the first page", () => {
      // Arrange - Given
      const input = undefined

      // Act - When
      const output = PaginationInputZod.page.parse(input)

      // Assert - Then
      const expected = 1
      assert.strictEqual(output, expected)
    })

    it("should read a page written as text", () => {
      // Arrange - Given
      const input = "3"

      // Act - When
      const output = PaginationInputZod.page.parse(input)

      // Assert - Then
      const expected = 3
      assert.strictEqual(output, expected)
    })
  })

  describe("PaginationInputZod.perPage", () => {
    it("should reject a page without any item", () => {
      // Arrange - Given
      const input = 0

      // Act - When
      const output = PaginationInputZod.perPage.safeParse(input).success

      // Assert - Then
      const expected = false
      assert.strictEqual(output, expected)
    })

    it("should accept the maximum items per page", () => {
      // Arrange - Given
      const input = PAGINATION_PER_PAGE_MAX

      // Act - When
      const output = PaginationInputZod.perPage.safeParse(input).success

      // Assert - Then
      const expected = true
      assert.strictEqual(output, expected)
    })

    it("should reject more than the maximum items per page", () => {
      // Arrange - Given
      const input = PAGINATION_PER_PAGE_MAX + 1

      // Act - When
      const output = PaginationInputZod.perPage.safeParse(input).success

      // Assert - Then
      const expected = false
      assert.strictEqual(output, expected)
    })

    it("should default to the default items per page", () => {
      // Arrange - Given
      const input = undefined

      // Act - When
      const output = PaginationInputZod.perPage.parse(input)

      // Assert - Then
      const expected = PAGINATION_PER_PAGE_DEFAULT
      assert.strictEqual(output, expected)
    })
  })

  describe("PaginationInformationZod.totalItems", () => {
    it("should accept an empty result", () => {
      // Arrange - Given
      const input = 0

      // Act - When
      const output = PaginationInformationZod.totalItems.safeParse(input).success

      // Assert - Then
      const expected = true
      assert.strictEqual(output, expected)
    })

    it("should reject a negative total", () => {
      // Arrange - Given
      const input = -1

      // Act - When
      const output = PaginationInformationZod.totalItems.safeParse(input).success

      // Assert - Then
      const expected = false
      assert.strictEqual(output, expected)
    })
  })

  describe("getDefaultCatchZod", () => {
    it("should fall back to the default value when the input is invalid", () => {
      // Arrange - Given
      const input = "not-a-number"

      // Act - When
      const output = getDefaultCatchZod(z.number(), 42).parse(input)

      // Assert - Then
      const expected = 42
      assert.strictEqual(output, expected)
    })

    it("should fall back to the default value when the input is missing", () => {
      // Arrange - Given
      const input = undefined

      // Act - When
      const output = getDefaultCatchZod(z.number(), 42).parse(input)

      // Assert - Then
      const expected = 42
      assert.strictEqual(output, expected)
    })

    it("should keep a valid input", () => {
      // Arrange - Given
      const input = 7

      // Act - When
      const output = getDefaultCatchZod(z.number(), 42).parse(input)

      // Assert - Then
      const expected = 7
      assert.strictEqual(output, expected)
    })
  })

  describe("getSortZod", () => {
    const SORTABLE_FIELDS = ["name", "createdAt"] as const

    it("should fall back to the default sort when the field is not sortable", () => {
      // Arrange - Given
      const input = { sortBy: "password", sortDirection: "sideways" }

      // Act - When
      const output = z.object(getSortZod(SORTABLE_FIELDS, "name")).parse(input)

      // Assert - Then
      const expected = { sortBy: "name", sortDirection: "asc" }
      assert.deepEqual(output, expected)
    })

    it("should keep a sortable field and its direction", () => {
      // Arrange - Given
      const input = { sortBy: "createdAt", sortDirection: "desc" }

      // Act - When
      const output = z.object(getSortZod(SORTABLE_FIELDS, "name")).parse(input)

      // Assert - Then
      const expected = { sortBy: "createdAt", sortDirection: "desc" }
      assert.deepEqual(output, expected)
    })

    it("should sort in the default direction of the entity", () => {
      // Arrange - Given
      const input = {}

      // Act - When
      const output = z.object(getSortZod(SORTABLE_FIELDS, "createdAt", "desc")).parse(input)

      // Assert - Then
      const expected = { sortBy: "createdAt", sortDirection: "desc" }
      assert.deepEqual(output, expected)
    })
  })

  describe("getGroupByZod", () => {
    const GROUPABLE_FIELDS = ["createdAt", "createdAtMonth"] as const

    it("should default to no grouping when no default is given", () => {
      // Arrange - Given
      const input = undefined

      // Act - When
      const output = getGroupByZod(GROUPABLE_FIELDS).parse(input)

      // Assert - Then
      const expected = null
      assert.strictEqual(output, expected)
    })

    it("should fall back to the default grouping when the input is missing", () => {
      // Arrange - Given
      const input = undefined

      // Act - When
      const output = getGroupByZod(GROUPABLE_FIELDS, "createdAtMonth").parse(input)

      // Assert - Then
      const expected = "createdAtMonth"
      assert.strictEqual(output, expected)
    })

    it("should fall back to the default grouping when the input is not a groupable field", () => {
      // Arrange - Given
      const input = "amountCents"

      // Act - When
      const output = getGroupByZod(GROUPABLE_FIELDS, "createdAtMonth").parse(input)

      // Assert - Then
      const expected = "createdAtMonth"
      assert.strictEqual(output, expected)
    })

    it("should keep no grouping when the input is null, even with a default grouping", () => {
      // Arrange - Given
      const input = null

      // Act - When
      const output = getGroupByZod(GROUPABLE_FIELDS, "createdAtMonth").parse(input)

      // Assert - Then
      const expected = null
      assert.strictEqual(output, expected)
    })

    it("should read an empty string as no grouping, even with a default grouping", () => {
      // Arrange - Given
      const input = ""

      // Act - When
      const output = getGroupByZod(GROUPABLE_FIELDS, "createdAtMonth").parse(input)

      // Assert - Then
      const expected = null
      assert.strictEqual(output, expected)
    })

    it("should keep a groupable field", () => {
      // Arrange - Given
      const input = "createdAt"

      // Act - When
      const output = getGroupByZod(GROUPABLE_FIELDS, "createdAtMonth").parse(input)

      // Assert - Then
      const expected = "createdAt"
      assert.strictEqual(output, expected)
    })
  })

  describe("getFilterArrayZod", () => {
    const STATUSES = ["active", "archived"] as const

    it("should keep real booleans, canonically ordered", () => {
      // Arrange - Given
      const input = [true, false]

      // Act - When
      const output = getFilterArrayZod(BooleanZod).parse(input)

      // Assert - Then
      const expected = [false, true]
      assert.deepEqual(output, expected)
    })

    it("should read a single value as a filter of that value", () => {
      // Arrange - Given
      const input = "true"

      // Act - When
      const output = getFilterArrayZod(BooleanZod).parse(input)

      // Assert - Then
      const expected = [true]
      assert.deepEqual(output, expected)
    })

    it("should drop the invalid values and keep each valid one once", () => {
      // Arrange - Given
      const input = ["archived", "unknown", "archived", { status: "active" }]

      // Act - When
      const output = getFilterArrayZod(z.enum(STATUSES)).parse(input)

      // Assert - Then
      const expected = ["archived"]
      assert.deepEqual(output, expected)
    })

    it("should read a filter without any valid value as no filter", () => {
      // Arrange - Given
      const input = { status: "active" }

      // Act - When
      const output = getFilterArrayZod(z.enum(STATUSES)).parse(input)

      // Assert - Then
      const expected = null
      assert.strictEqual(output, expected)
    })

    it("should read an empty value as no filter, overriding a default filter", () => {
      // Arrange - Given
      const input = ""

      // Act - When
      const output = getDefaultCatchZod(getFilterArrayZod(z.enum(STATUSES)), ["active"]).parse(
        input,
      )

      // Assert - Then
      const expected = null
      assert.strictEqual(output, expected)
    })

    it("should read a missing filter as no filter, so stripping the defaults leaves a cleared filter out of the URL", () => {
      // Arrange - Given
      const input = {}

      // Act - When
      const output = z.object({ status: getFilterArrayZod(z.enum(STATUSES)) }).parse(input)

      // Assert - Then
      const expected = { status: null }
      assert.deepEqual(output, expected)
    })

    it("should describe the values the filter takes in its input JSON Schema", () => {
      // Arrange - Given
      const input = { status: getFilterArrayZod(z.enum(STATUSES)) }

      // Act - When
      const output = JSON.stringify(z.toJSONSchema(z.object(input), { io: "input" }))

      // Assert - Then
      const expected = JSON.stringify({ type: "string", enum: STATUSES })
      assert.ok(output.includes(expected))
    })
  })

  describe("getCalendarDayFilterZod", () => {
    it("should keep an existing day", () => {
      // Arrange - Given
      const input = "2026-12-08"

      // Act - When
      const output = getCalendarDayFilterZod().parse(input)

      // Assert - Then
      const expected = "2026-12-08"
      assert.strictEqual(output, expected)
    })

    it("should read an unparsable day as no bound", () => {
      // Arrange - Given
      const input = "next week"

      // Act - When
      const output = getCalendarDayFilterZod().parse(input)

      // Assert - Then
      const expected = null
      assert.strictEqual(output, expected)
    })
  })
})
