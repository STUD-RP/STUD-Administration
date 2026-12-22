import { call } from "@orpc/server"
import type { AssociationBankSettings, AssociationSummary } from "@repo/models/Association"
import type { AssociationBankSettingsV1 } from "@repo/models/AssociationV1"
import { ASSOCIATION_CNAMUS_BANK_SETTINGS_MOCK } from "@repo/models/mock/Association"
import assert from "node:assert/strict"
import { describe, it } from "bun:test"
import {
  createAssociationTest,
  createAuthTest,
  getHistoryTest,
  getTestContext,
} from "../../../_test/utils.ts"
import { apiRouter } from "../../router.ts"
import type { Caller } from "../getCaller.ts"
import type { RequestV1TestOutput } from "../_test/utils.ts"
import {
  CALLER_STUDRP_ADMIN,
  getAssociationCaller,
  getServiceCaller,
  requestV1Test,
} from "../_test/utils.ts"

const { bankAccount: BANK_ACCOUNT, sumupAccount: SUMUP_ACCOUNT } =
  ASSOCIATION_CNAMUS_BANK_SETTINGS_MOCK

const BANK_SETTINGS: AssociationBankSettingsV1 = {
  iban: "FR7630006000011234567890189",
  sumupMerchantCode: "MC7XK2PQ",
  sumupApiKey: "sup_sk_exemple_a_remplacer",
}

const putBankSettingsTest = async (caller: Caller, body: unknown): Promise<RequestV1TestOutput> => {
  return await requestV1Test({
    method: "PUT",
    path: "/v1/associations/cnamus/bank-settings",
    caller,
    body,
  })
}

const getStoredBankSettingsTest = async (
  association: AssociationSummary,
): Promise<AssociationBankSettings> => {
  const { authorization } = await createAuthTest({ role: "superAdministrator" })
  const headers = { authorization }
  return await call(
    apiRouter.association.getBankSettings,
    { params: { id: association.id }, headers },
    { context: getTestContext(headers) },
  )
}

describe("putBankSettings", () => {
  for (const [description, caller] of [
    ["a board member of the association", getAssociationCaller("cnamus", "BUREAU")],
    ["the money service", getServiceCaller("money")],
  ] as const) {
    it(`should answer 403 to ${description}, and save nothing`, async () => {
      // Arrange - Given
      const cnamus = await createAssociationTest("CNAMUS")

      // Act - When
      const { status: output } = await putBankSettingsTest(caller, BANK_SETTINGS)

      // Assert - Then
      const expected = 403
      assert.strictEqual(output, expected)
      const expectedBankSettings = { bankAccount: null, sumupAccount: null }
      assert.deepEqual(await getStoredBankSettingsTest(cnamus), expectedBankSettings)
    })
  }

  it("should save the bank settings, and answer them masked with the time of the change", async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")

    // Act - When
    const { status, body } = await putBankSettingsTest(CALLER_STUDRP_ADMIN, BANK_SETTINGS)

    // Assert - Then
    const { updatedAt, ...bankSettings } = body as { updatedAt: string }
    const output = { status, bankSettings }
    const expected = {
      status: 200,
      bankSettings: {
        iban: "FR76 **** **** **** **** **** 189",
        sumupMerchantCode: "MC7X****",
        sumupApiKeySet: true,
      },
    }
    assert.deepEqual(output, expected)
    assert.strictEqual(new Date(updatedAt).toISOString(), updatedAt)
    const expectedStored = {
      bankAccount: { holderName: null, iban: BANK_SETTINGS.iban, bic: null },
      sumupAccount: { merchantCode: BANK_SETTINGS.sumupMerchantCode },
    }
    assert.deepEqual(await getStoredBankSettingsTest(cnamus), expectedStored)
  })

  for (const [description, iban, expected] of [
    ["keep the holder name and the BIC of the same IBAN", BANK_ACCOUNT.iban, BANK_ACCOUNT],
    [
      "remove the holder name and the BIC of another IBAN",
      BANK_SETTINGS.iban,
      { holderName: null, iban: BANK_SETTINGS.iban, bic: null },
    ],
  ] as const) {
    it(`should ${description}`, async () => {
      // Arrange - Given
      const cnamus = await createAssociationTest("CNAMUS", {
        bankAccount: BANK_ACCOUNT,
        sumupAccount: { ...SUMUP_ACCOUNT, apiKey: "sup_sk_test" },
      })

      // Act - When
      await putBankSettingsTest(CALLER_STUDRP_ADMIN, { ...BANK_SETTINGS, iban })

      // Assert - Then
      const { bankAccount: output } = await getStoredBankSettingsTest(cnamus)
      assert.deepEqual(output, expected)
    })
  }

  for (const [field, value] of [
    ["iban", "FR7630006000011234567890180"],
    ["iban", undefined],
    ["sumupMerchantCode", ""],
    ["sumupApiKey", null],
  ] as const) {
    it(`should answer 422, name "${field}" and never repeat it when it is "${value}"`, async () => {
      // Arrange - Given
      await createAssociationTest("CNAMUS")

      // Act - When
      const { status, body } = await putBankSettingsTest(CALLER_STUDRP_ADMIN, {
        ...BANK_SETTINGS,
        [field]: value,
      })

      // Assert - Then
      const { errors } = body as { errors: Array<{ field: string }> }
      const output = { status, field: errors[0]?.field }
      const expected = { status: 422, field }
      assert.deepEqual(output, expected)
      assert.doesNotMatch(JSON.stringify(body), /FR76|sup_sk/u)
    })
  }

  it("should answer 404 for an association that does not exist", async () => {
    // Arrange - Given

    // Act - When
    const { status: output } = await putBankSettingsTest(CALLER_STUDRP_ADMIN, BANK_SETTINGS)

    // Assert - Then
    const expected = 404
    assert.strictEqual(output, expected)
  })

  it("should record in the history the user of the administration app who called", async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const alice = await createAuthTest({ role: "superAdministrator" })

    // Act - When
    await putBankSettingsTest({ ...CALLER_STUDRP_ADMIN, id: alice.userId }, BANK_SETTINGS)

    // Assert - Then
    const history = await getHistoryTest({
      superAdministrator: alice,
      entityTable: "Association",
      entityId: cnamus.id,
    })
    const output = new Set(
      history.map((change) => {
        return change.modifiedBy
      }),
    )
    const expected = new Set([alice.userId])
    assert.deepEqual(output, expected)
  })
})
