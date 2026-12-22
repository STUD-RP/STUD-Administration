import assert from "node:assert/strict"
import { describe, it } from "bun:test"
import {
  AssociationSearchQueryZodObject,
  BICZod,
  IBAN_MAX_LENGTH,
  IBANZod,
  SIRETZod,
  ASSOCIATION_SLUG_MAX_LENGTH,
  AssociationZod,
  formatIBAN,
  formatSIRET,
  getAssociationSlugSuggestion,
  maskIBAN,
} from "../Association.ts"

describe("Association", () => {
  describe("getAssociationSlugSuggestion", () => {
    for (const [name, expected] of [
      ["CNAMUS", "cnamus"],
      ["BDA Kléber", "bda-kleber"],
      ["Ciné-club  Orangerie !", "cine-club-orangerie"],
      ["", ""],
      ["!!", ""],
    ] as const) {
      it(`should suggest "${expected}" for "${name}"`, () => {
        // Arrange - Given
        const input = name

        // Act - When
        const output = getAssociationSlugSuggestion(input)

        // Assert - Then
        assert.strictEqual(output, expected)
      })
    }

    it("should suggest a valid slug for a name longer than the maximum length, cut on a space", () => {
      // Arrange - Given
      const nameStart = "".padEnd(ASSOCIATION_SLUG_MAX_LENGTH - 1, "a")
      const input = `${nameStart} b`

      // Act - When
      const output = getAssociationSlugSuggestion(input)

      // Assert - Then
      const expected = nameStart
      assert.strictEqual(output, expected)
      assert.strictEqual(AssociationZod.slug.safeParse(output).success, true)
    })
  })

  describe("maskIBAN", () => {
    it("should keep only the first 4 and the last 3 characters", () => {
      // Arrange - Given
      const input = "FR7630006000011234567890189"

      // Act - When
      const output = formatIBAN(maskIBAN(input))

      // Assert - Then
      const expected = "FR76 **** **** **** **** **** 189"
      assert.strictEqual(output, expected)
    })
  })

  describe("SIRETZod", () => {
    it("should accept a valid SIRET typed with spaces, without its spaces", () => {
      // Arrange - Given
      const input = "775 672 271 00001"

      // Act - When
      const output = SIRETZod.parse(input)

      // Assert - Then
      const expected = "77567227100001"
      assert.strictEqual(output, expected)
    })

    it("should reject a SIRET failing the checksum", () => {
      // Arrange - Given
      const input = "77567227100002"

      // Act - When
      const output = SIRETZod.safeParse(input).success

      // Assert - Then
      const expected = false
      assert.strictEqual(output, expected)
    })

    it("should reject a SIRET missing a digit", () => {
      // Arrange - Given
      const input = "7756722710000"

      // Act - When
      const output = SIRETZod.safeParse(input).success

      // Assert - Then
      const expected = false
      assert.strictEqual(output, expected)
    })
  })

  describe("IBANZod", () => {
    it("should accept a valid IBAN typed with spaces, without its spaces", () => {
      // Arrange - Given
      const input = "GB82 WEST 1234 5698 7654 32"

      // Act - When
      const output = IBANZod.parse(input)

      // Assert - Then
      const expected = "GB82WEST12345698765432"
      assert.strictEqual(output, expected)
    })

    it("should accept a valid IBAN typed in lowercase, in uppercase", () => {
      // Arrange - Given
      const input = "gb82west12345698765432"

      // Act - When
      const output = IBANZod.parse(input)

      // Assert - Then
      const expected = "GB82WEST12345698765432"
      assert.strictEqual(output, expected)
    })

    it("should reject an IBAN failing the checksum", () => {
      // Arrange - Given
      const input = "GB82WEST12345698765433"

      // Act - When
      const output = IBANZod.safeParse(input).success

      // Assert - Then
      const expected = false
      assert.strictEqual(output, expected)
    })

    for (const input of ["FR-6", "é", "FR76 !!!! 0000 0000 00"]) {
      it(`should reject "${input}", which is not made of letters and digits only`, () => {
        // Arrange - Given

        // Act - When
        const output = IBANZod.safeParse(input).success

        // Assert - Then
        const expected = false
        assert.strictEqual(output, expected)
      })
    }

    it("should reject an IBAN longer than the maximum length", () => {
      // Arrange - Given
      const input = "FR76".padEnd(IBAN_MAX_LENGTH + 1, "1")

      // Act - When
      const output = IBANZod.safeParse(input).success

      // Assert - Then
      const expected = false
      assert.strictEqual(output, expected)
    })
  })

  describe("BICZod", () => {
    it("should accept a BIC of the primary office, without its branch code", () => {
      // Arrange - Given
      const input = "BNPAFRPP"

      // Act - When
      const output = BICZod.safeParse(input).success

      // Assert - Then
      const expected = true
      assert.strictEqual(output, expected)
    })

    it("should accept a BIC with its branch code, in uppercase", () => {
      // Arrange - Given
      const input = "psstfrppstr"

      // Act - When
      const output = BICZod.parse(input)

      // Assert - Then
      const expected = "PSSTFRPPSTR"
      assert.strictEqual(output, expected)
    })

    it("should reject a BIC with an incomplete branch code", () => {
      // Arrange - Given
      const input = "BNPAFRPPX"

      // Act - When
      const output = BICZod.safeParse(input).success

      // Assert - Then
      const expected = false
      assert.strictEqual(output, expected)
    })
  })

  describe("formatIBAN", () => {
    it("should group the IBAN by 4 characters", () => {
      // Arrange - Given
      const input = "FR0430004008191000765432117"

      // Act - When
      const output = formatIBAN(input)

      // Assert - Then
      const expected = "FR04 3000 4008 1910 0076 5432 117"
      assert.strictEqual(output, expected)
    })
  })

  describe("formatSIRET", () => {
    it("should group the SIREN by 3 digits, followed by the NIC", () => {
      // Arrange - Given
      const input = "77567227100001"

      // Act - When
      const output = formatSIRET(input)

      // Assert - Then
      const expected = "775 672 271 00001"
      assert.strictEqual(output, expected)
    })
  })

  describe("AssociationSearchQueryZodObject", () => {
    it("should drop an unknown country and keep the valid ones", () => {
      // Arrange - Given
      const input = { addressCountryISO: ["FR", "ZZ", "DE"] }

      // Act - When
      const output = AssociationSearchQueryZodObject.parse(input).addressCountryISO

      // Assert - Then
      const expected = ["DE", "FR"]
      assert.deepEqual(output, expected)
    })

    it("should read the bank account filter from the query string", () => {
      // Arrange - Given
      const input = { hasBankAccount: "true" }

      // Act - When
      const output = AssociationSearchQueryZodObject.parse(input).hasBankAccount

      // Assert - Then
      const expected = [true]
      assert.deepEqual(output, expected)
    })

    it("should fall back to the default sort on an unknown sortable field", () => {
      // Arrange - Given
      const input = { sortBy: "bankAccountIBAN" }

      // Act - When
      const output = AssociationSearchQueryZodObject.parse(input).sortBy

      // Assert - Then
      const expected = "name"
      assert.strictEqual(output, expected)
    })
  })
})
