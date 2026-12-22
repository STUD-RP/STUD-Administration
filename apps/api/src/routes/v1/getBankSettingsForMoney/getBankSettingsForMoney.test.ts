import { ASSOCIATION_CNAMUS_BANK_SETTINGS_MOCK } from "@repo/models/mock/Association"
import assert from "node:assert/strict"
import { describe, it } from "bun:test"
import type { AssociationSettingsTest } from "../../../_test/utils.ts"
import { createAssociationTest } from "../../../_test/utils.ts"
import { SERVICE_MONEY } from "../getHasAccess.ts"
import {
  CALLER_STUDRP_ADMIN,
  getAssociationCaller,
  getServiceCaller,
  requestV1Test,
} from "../_test/utils.ts"

const ROUTE = { method: "GET", path: "/v1/internal/associations/cnamus/bank-settings" } as const

const BANK_SETTINGS = {
  bankAccount: ASSOCIATION_CNAMUS_BANK_SETTINGS_MOCK.bankAccount,
  sumupAccount: { ...ASSOCIATION_CNAMUS_BANK_SETTINGS_MOCK.sumupAccount, apiKey: "sup_sk_test" },
} as const satisfies AssociationSettingsTest

describe("getBankSettingsForMoney", () => {
  for (const [description, caller] of [
    ["the team of STUD'RP", CALLER_STUDRP_ADMIN],
    ["a board member of the association", getAssociationCaller("cnamus", "BUREAU")],
    ["another service", getServiceCaller("back")],
    [
      "a user named after the money service",
      { ...getAssociationCaller("cnamus", "BUREAU"), id: SERVICE_MONEY },
    ],
  ] as const) {
    it(`should answer 403 to ${description}`, async () => {
      // Arrange - Given
      await createAssociationTest("CNAMUS", BANK_SETTINGS)

      // Act - When
      const { status: output } = await requestV1Test({ ...ROUTE, caller })

      // Assert - Then
      const expected = 403
      assert.strictEqual(output, expected)
    })
  }

  it("should answer the bank settings in clear and the commission rate to the money service", async () => {
    // Arrange - Given
    await createAssociationTest("CNAMUS", { ...BANK_SETTINGS, commissionRate: 0.03 })

    // Act - When
    const output = await requestV1Test({ ...ROUTE, caller: getServiceCaller(SERVICE_MONEY) })

    // Assert - Then
    const expected = {
      status: 200,
      body: {
        iban: BANK_SETTINGS.bankAccount.iban,
        sumupMerchantCode: BANK_SETTINGS.sumupAccount.merchantCode,
        sumupApiKey: BANK_SETTINGS.sumupAccount.apiKey,
        commissionRate: 0.03,
      },
    }
    assert.deepEqual(output, expected)
  })

  for (const [description, settings] of [
    ["a bank account", { sumupAccount: BANK_SETTINGS.sumupAccount }],
    ["a SumUp account", { bankAccount: BANK_SETTINGS.bankAccount }],
  ] as const) {
    it(`should answer 404 for an association without ${description}`, async () => {
      // Arrange - Given
      await createAssociationTest("CNAMUS", settings)

      // Act - When
      const { status: output } = await requestV1Test({
        ...ROUTE,
        caller: getServiceCaller(SERVICE_MONEY),
      })

      // Assert - Then
      const expected = 404
      assert.strictEqual(output, expected)
    })
  }

  it("should answer 404 for an association that does not exist", async () => {
    // Arrange - Given

    // Act - When
    const { status: output } = await requestV1Test({
      ...ROUTE,
      caller: getServiceCaller(SERVICE_MONEY),
    })

    // Assert - Then
    const expected = 404
    assert.strictEqual(output, expected)
  })
})
