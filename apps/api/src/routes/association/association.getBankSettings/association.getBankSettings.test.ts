import { call, ORPCError } from "@orpc/server"
import { ASSOCIATION_CNAMUS_BANK_SETTINGS_MOCK } from "@repo/models/mock/Association"
import crypto from "node:crypto"
import assert from "node:assert/strict"
import { describe, it } from "bun:test"
import type { ApiInputs } from "../../../_test/utils.ts"
import { createAssociationTest, createAuthTest, getTestContext } from "../../../_test/utils.ts"
import { apiRouter } from "../../router.ts"

const { bankAccount, sumupAccount } = ASSOCIATION_CNAMUS_BANK_SETTINGS_MOCK

describe("association.getBankSettings", () => {
  it('should return "UNAUTHORIZED" when no authorization header is provided', async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS", { bankAccount })
    const input: ApiInputs["association"]["getBankSettings"] = {
      params: { id: cnamus.id },
      headers: {},
    }
    const context = getTestContext(input.headers)

    // Act - When
    const output = call(apiRouter.association.getBankSettings, input, { context })

    // Assert - Then
    const expected = new ORPCError("UNAUTHORIZED")
    await assert.rejects(output, expected)
  })

  it('should return "FORBIDDEN" to an association administrator for their own association', async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS", { bankAccount })
    const alice = await createAuthTest({ associationIds: [cnamus.id] })
    const input: ApiInputs["association"]["getBankSettings"] = {
      params: { id: cnamus.id },
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    const output = call(apiRouter.association.getBankSettings, input, { context })

    // Assert - Then
    const expected = new ORPCError("FORBIDDEN", {
      message: 'Only a "superAdministrator" reads the bank settings of associations.',
    })
    await assert.rejects(output, expected)
  })

  it("should return the bank account and the SumUp account to a super administrator, without the API key", async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS", {
      bankAccount,
      sumupAccount: { ...sumupAccount, apiKey: "sup_sk_test" },
    })
    const alice = await createAuthTest({ role: "superAdministrator" })
    const input: ApiInputs["association"]["getBankSettings"] = {
      params: { id: cnamus.id },
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    const output = await call(apiRouter.association.getBankSettings, input, { context })

    // Assert - Then
    const expected = ASSOCIATION_CNAMUS_BANK_SETTINGS_MOCK
    assert.deepEqual(output, expected)
  })

  it("should return neither account when the association has none", async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const alice = await createAuthTest({ role: "superAdministrator" })
    const input: ApiInputs["association"]["getBankSettings"] = {
      params: { id: cnamus.id },
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    const output = await call(apiRouter.association.getBankSettings, input, { context })

    // Assert - Then
    const expected = { bankAccount: null, sumupAccount: null }
    assert.deepEqual(output, expected)
  })

  it('should return "NOT_FOUND" when the association does not exist', async () => {
    // Arrange - Given
    const alice = await createAuthTest({ role: "superAdministrator" })
    const associationId = crypto.randomUUIDv7()
    const input: ApiInputs["association"]["getBankSettings"] = {
      params: { id: associationId },
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    const output = call(apiRouter.association.getBankSettings, input, { context })

    // Assert - Then
    const expected = new ORPCError("NOT_FOUND", {
      message: `Association "${associationId}" does not exist.`,
    })
    await assert.rejects(output, expected)
  })
})
