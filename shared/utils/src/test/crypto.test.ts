import assert from "node:assert/strict"
import { describe, it } from "bun:test"
import { decrypt, encrypt, getIsSecretEqual } from "../crypto.ts"

const TEST_SECRET = "test-secret-for-encryption"

describe("crypto", () => {
  describe("encrypt and decrypt", () => {
    for (const text of ["FR0430004008191000765432117", "", "clé-你好-🔑", "a".repeat(1000)]) {
      it(`should read back the ${text.length} characters of "${text.slice(0, 27)}"`, () => {
        // Arrange - Given
        const encrypted = encrypt(text, TEST_SECRET)

        // Act - When
        const output = decrypt(encrypted, TEST_SECRET)

        // Assert - Then
        const expected = text
        assert.strictEqual(output, expected)
      })
    }

    it("should encrypt the same text differently each time", () => {
      // Arrange - Given
      const text = "FR0430004008191000765432117"

      // Act - When
      const output = [encrypt(text, TEST_SECRET), encrypt(text, TEST_SECRET)]

      // Assert - Then
      const [first, second] = output
      assert.notStrictEqual(first, second)
    })

    it("should still read a text encrypted before, so the stored values never become unreadable", () => {
      // Arrange - Given
      const encryptedBefore =
        "sy3FTB8G7r+JpumxokR8aGMpkslWgnrUuQh3ZZFeiIo/0nEcPAgUvi/hfbxOpbKCwnyh9kqrAw=="

      // Act - When
      const output = decrypt(encryptedBefore, TEST_SECRET)

      // Assert - Then
      const expected = "FR0430004008191000765432117"
      assert.strictEqual(output, expected)
    })

    it("should refuse to decrypt with another secret", () => {
      // Arrange - Given
      const encrypted = encrypt("FR0430004008191000765432117", TEST_SECRET)

      // Act - When
      const output = (): string => {
        return decrypt(encrypted, `${TEST_SECRET}-other`)
      }

      // Assert - Then
      assert.throws(output)
    })

    it("should refuse to decrypt an altered text", () => {
      // Arrange - Given
      const encrypted = Buffer.from(encrypt("FR0430004008191000765432117", TEST_SECRET), "base64")
      const lastIndex = encrypted.length - 1
      encrypted.writeUInt8(encrypted.readUInt8(lastIndex) ^ 1, lastIndex)

      // Act - When
      const output = (): string => {
        return decrypt(encrypted.toString("base64"), TEST_SECRET)
      }

      // Assert - Then
      assert.throws(output)
    })
  })

  describe("getIsSecretEqual", () => {
    for (const [description, input, expected] of [
      ["the secret", TEST_SECRET, true],
      ["another text of the same length", TEST_SECRET.toUpperCase(), false],
      ["the start of the secret", TEST_SECRET.slice(0, -1), false],
      ["an empty text", "", false],
    ] as const) {
      it(`should return ${expected} for ${description}`, () => {
        // Arrange - Given
        const secret = TEST_SECRET

        // Act - When
        const output = getIsSecretEqual(input, secret)

        // Assert - Then
        assert.strictEqual(output, expected)
      })
    }
  })
})
