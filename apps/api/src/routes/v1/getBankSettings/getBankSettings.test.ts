import { ASSOCIATION_CNAMUS_BANK_SETTINGS_MOCK } from "@repo/models/mock/Association"
import assert from "node:assert/strict"
import { describe, it } from "bun:test"
import { createAssociationTest } from "../../../_test/utils.ts"
import {
  CALLER_STUDRP_ADMIN,
  getAssociationCaller,
  getServiceCaller,
  requestV1Test,
} from "../_test/utils.ts"

const ROUTE = { method: "GET", path: "/v1/associations/cnamus/bank-settings" } as const

describe("getBankSettings", () => {
  for (const [description, caller] of [
    ["a board member of the association", getAssociationCaller("cnamus", "BUREAU")],
    ["the money service", getServiceCaller("money")],
  ] as const) {
    it(`should answer 403 to ${description}`, async () => {
      // Arrange - Given
      await createAssociationTest("CNAMUS")

      // Act - When
      const { status: output } = await requestV1Test({ ...ROUTE, caller })

      // Assert - Then
      const expected = 403
      assert.strictEqual(output, expected)
    })
  }

  it("should answer the masked bank settings", async () => {
    // Arrange - Given
    const { bankAccount, sumupAccount } = ASSOCIATION_CNAMUS_BANK_SETTINGS_MOCK
    await createAssociationTest("CNAMUS", {
      bankAccount,
      sumupAccount: { ...sumupAccount, apiKey: "sup_sk_test" },
    })

    // Act - When
    const output = await requestV1Test({ ...ROUTE, caller: CALLER_STUDRP_ADMIN })

    // Assert - Then
    const expected = {
      status: 200,
      body: {
        iban: "FR04 **** **** **** **** **** 117",
        sumupMerchantCode: "MC7X****",
        sumupApiKeySet: true,
      },
    }
    assert.deepEqual(output, expected)
  })

  it("should answer empty bank settings while none is set", async () => {
    // Arrange - Given
    await createAssociationTest("CNAMUS")

    // Act - When
    const output = await requestV1Test({ ...ROUTE, caller: CALLER_STUDRP_ADMIN })

    // Assert - Then
    const expected = {
      status: 200,
      body: { iban: "", sumupMerchantCode: "", sumupApiKeySet: false },
    }
    assert.deepEqual(output, expected)
  })

  it("should answer 404 for an association that does not exist", async () => {
    // Arrange - Given

    // Act - When
    const { status: output } = await requestV1Test({ ...ROUTE, caller: CALLER_STUDRP_ADMIN })

    // Assert - Then
    const expected = 404
    assert.strictEqual(output, expected)
  })
})
