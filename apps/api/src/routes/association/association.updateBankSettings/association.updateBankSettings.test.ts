import { call, ORPCError } from "@orpc/server"
import type {
  Association,
  AssociationBankAccount,
  AssociationBankSettings,
} from "@repo/models/Association"
import { maskIBAN } from "@repo/models/Association"
import { ASSOCIATION_CNAMUS_BANK_SETTINGS_MOCK } from "@repo/models/mock/Association"
import { decrypt } from "@repo/utils/crypto"
import crypto from "node:crypto"
import assert from "node:assert/strict"
import { describe, it } from "bun:test"
import type { ApiInputs, CreateAuthTestOutput, HistoryChangeTest } from "../../../_test/utils.ts"
import {
  createAssociationTest,
  createAuthTest,
  getAssociationSecretsStored,
  getHistoryTest,
  getTestContext,
} from "../../../_test/utils.ts"
import { ENCRYPTION_KEY } from "../../../configuration.ts"
import { apiRouter } from "../../router.ts"

const { bankAccount: BANK_ACCOUNT, sumupAccount: SUMUP_ACCOUNT } =
  ASSOCIATION_CNAMUS_BANK_SETTINGS_MOCK
const SUMUP_API_KEY = "sup_sk_test"
const SUMUP_API_KEY_MASKED = "********"

const BANK_ACCOUNT_KEHL = {
  holderName: "Amicale des Ingénieurs du Rhin",
  iban: "DE32664513460012345678",
  bic: "SOLADES1KEL",
} as const satisfies AssociationBankAccount

interface UpdateBankSettingsTestInput {
  user: CreateAuthTestOutput
  associationId: Association["id"]
  bankSettings: ApiInputs["association"]["updateBankSettings"]["body"]
}
const updateBankSettingsTest = async (input: UpdateBankSettingsTestInput): Promise<void> => {
  const { user, associationId, bankSettings } = input
  const headers = { authorization: user.authorization }
  await call(
    apiRouter.association.updateBankSettings,
    { params: { id: associationId }, body: bankSettings, headers },
    { context: getTestContext(headers) },
  )
}

const getBankSettingsTest = async (
  user: CreateAuthTestOutput,
  associationId: Association["id"],
): Promise<AssociationBankSettings> => {
  const headers = { authorization: user.authorization }
  return await call(
    apiRouter.association.getBankSettings,
    { params: { id: associationId }, headers },
    { context: getTestContext(headers) },
  )
}

const getSumupApiKeyTest = async (associationId: Association["id"]): Promise<string | null> => {
  const { sumupApiKey } = await getAssociationSecretsStored(associationId)
  return sumupApiKey == null ? null : decrypt(sumupApiKey, ENCRYPTION_KEY)
}

const getBankSettingsHistoryTest = async (
  user: CreateAuthTestOutput,
  associationId: Association["id"],
): Promise<Set<Pick<HistoryChangeTest, "field" | "oldValue" | "newValue">>> => {
  const history = await getHistoryTest({
    superAdministrator: user,
    entityTable: "Association",
    entityId: associationId,
  })
  return new Set(
    history.map(({ field, oldValue, newValue }) => {
      return { field, oldValue, newValue }
    }),
  )
}

describe("association.updateBankSettings", () => {
  it('should return "UNAUTHORIZED" when no authorization header is provided', async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const input: ApiInputs["association"]["updateBankSettings"] = {
      params: { id: cnamus.id },
      body: { bankAccount: BANK_ACCOUNT, sumupAccount: null },
      headers: {},
    }
    const context = getTestContext(input.headers)

    // Act - When
    const output = call(apiRouter.association.updateBankSettings, input, { context })

    // Assert - Then
    const expected = new ORPCError("UNAUTHORIZED")
    await assert.rejects(output, expected)
  })

  it('should return "FORBIDDEN" to an association administrator for their own association, and update nothing', async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS", { bankAccount: BANK_ACCOUNT })
    const alice = await createAuthTest({ associationIds: [cnamus.id] })
    const bob = await createAuthTest({ role: "superAdministrator" })

    // Act - When
    const output = updateBankSettingsTest({
      user: alice,
      associationId: cnamus.id,
      bankSettings: { bankAccount: BANK_ACCOUNT_KEHL, sumupAccount: null },
    })

    // Assert - Then
    const expected = new ORPCError("FORBIDDEN", {
      message: 'Only a "superAdministrator" updates the bank settings of associations.',
    })
    await assert.rejects(output, expected)
    const expectedBankSettings = { bankAccount: BANK_ACCOUNT, sumupAccount: null }
    assert.deepEqual(await getBankSettingsTest(bob, cnamus.id), expectedBankSettings)
  })

  it("should set the accounts of only the chosen association for a super administrator", async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const adecaweb = await createAssociationTest("ADECAWEB")
    const alice = await createAuthTest({ role: "superAdministrator" })

    // Act - When
    await updateBankSettingsTest({
      user: alice,
      associationId: cnamus.id,
      bankSettings: {
        bankAccount: { ...BANK_ACCOUNT_KEHL, iban: "de32 6645 1346 0012 3456 78" },
        sumupAccount: { ...SUMUP_ACCOUNT, apiKey: SUMUP_API_KEY },
      },
    })

    // Assert - Then
    const output = [
      await getBankSettingsTest(alice, cnamus.id),
      await getBankSettingsTest(alice, adecaweb.id),
    ]
    const expected = [
      { bankAccount: BANK_ACCOUNT_KEHL, sumupAccount: SUMUP_ACCOUNT },
      { bankAccount: null, sumupAccount: null },
    ]
    assert.deepEqual(output, expected)
  })

  it("should store the IBAN and the SumUp API key encrypted", async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const alice = await createAuthTest({ role: "superAdministrator" })

    // Act - When
    await updateBankSettingsTest({
      user: alice,
      associationId: cnamus.id,
      bankSettings: {
        bankAccount: BANK_ACCOUNT,
        sumupAccount: { ...SUMUP_ACCOUNT, apiKey: SUMUP_API_KEY },
      },
    })

    // Assert - Then
    const { iban, sumupApiKey } = await getAssociationSecretsStored(cnamus.id)
    const output = [iban, sumupApiKey].map((encrypted) => {
      return decrypt(encrypted ?? "", ENCRYPTION_KEY)
    })
    const expected = [BANK_ACCOUNT.iban, SUMUP_API_KEY]
    assert.deepEqual(output, expected)
    assert.notStrictEqual(iban, BANK_ACCOUNT.iban)
    assert.notStrictEqual(sumupApiKey, SUMUP_API_KEY)
  })

  it("should set a bank account with only an IBAN", async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS", { bankAccount: BANK_ACCOUNT })
    const alice = await createAuthTest({ role: "superAdministrator" })
    const bankAccount = { holderName: null, iban: BANK_ACCOUNT_KEHL.iban, bic: null }

    // Act - When
    await updateBankSettingsTest({
      user: alice,
      associationId: cnamus.id,
      bankSettings: { bankAccount, sumupAccount: null },
    })

    // Assert - Then
    const output = await getBankSettingsTest(alice, cnamus.id)
    const expected = { bankAccount, sumupAccount: null }
    assert.deepEqual(output, expected)
  })

  for (const [description, iban] of [
    ["an empty", ""],
    ["a null", null],
    ["a missing", undefined],
    ["an invalid", "FR0430004008191000765432118"],
  ] as const) {
    it(`should return "BAD_REQUEST" for a bank account with ${description} IBAN, and update nothing`, async () => {
      // Arrange - Given
      const cnamus = await createAssociationTest("CNAMUS", { bankAccount: BANK_ACCOUNT })
      const alice = await createAuthTest({ role: "superAdministrator" })

      // Act - When
      const output = updateBankSettingsTest({
        user: alice,
        associationId: cnamus.id,
        bankSettings: {
          bankAccount: { ...BANK_ACCOUNT_KEHL, iban } as AssociationBankAccount,
          sumupAccount: null,
        },
      })

      // Assert - Then
      const expected = { code: "BAD_REQUEST" }
      await assert.rejects(output, expected)
      const expectedBankSettings = { bankAccount: BANK_ACCOUNT, sumupAccount: null }
      assert.deepEqual(await getBankSettingsTest(alice, cnamus.id), expectedBankSettings)
    })
  }

  it("should keep the stored SumUp API key when none is given, even when the merchant code changes", async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS", {
      sumupAccount: { ...SUMUP_ACCOUNT, apiKey: SUMUP_API_KEY },
    })
    const alice = await createAuthTest({ role: "superAdministrator" })

    // Act - When
    await updateBankSettingsTest({
      user: alice,
      associationId: cnamus.id,
      bankSettings: {
        bankAccount: null,
        sumupAccount: { merchantCode: "MC2", apiKey: null },
      },
    })

    // Assert - Then
    const output = [
      await getBankSettingsTest(alice, cnamus.id),
      await getSumupApiKeyTest(cnamus.id),
    ]
    const expected = [{ bankAccount: null, sumupAccount: { merchantCode: "MC2" } }, SUMUP_API_KEY]
    assert.deepEqual(output, expected)
  })

  it('should return "BAD_REQUEST" for a new SumUp account without its API key, and update nothing', async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const alice = await createAuthTest({ role: "superAdministrator" })

    // Act - When
    const output = updateBankSettingsTest({
      user: alice,
      associationId: cnamus.id,
      bankSettings: {
        bankAccount: BANK_ACCOUNT,
        sumupAccount: { ...SUMUP_ACCOUNT, apiKey: null },
      },
    })

    // Assert - Then
    const expected = new ORPCError("BAD_REQUEST", {
      message: `Association "${cnamus.id}" has no SumUp API key to keep.`,
    })
    await assert.rejects(output, expected)
    const expectedBankSettings = { bankAccount: null, sumupAccount: null }
    assert.deepEqual(await getBankSettingsTest(alice, cnamus.id), expectedBankSettings)
  })

  it("should remove both accounts, the stored SumUp API key included", async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS", {
      bankAccount: BANK_ACCOUNT,
      sumupAccount: { ...SUMUP_ACCOUNT, apiKey: SUMUP_API_KEY },
    })
    const alice = await createAuthTest({ role: "superAdministrator" })

    // Act - When
    await updateBankSettingsTest({
      user: alice,
      associationId: cnamus.id,
      bankSettings: { bankAccount: null, sumupAccount: null },
    })

    // Assert - Then
    const output = [
      await getBankSettingsTest(alice, cnamus.id),
      await getAssociationSecretsStored(cnamus.id),
    ]
    const expected = [
      { bankAccount: null, sumupAccount: null },
      { iban: null, sumupApiKey: null },
    ]
    assert.deepEqual(output, expected)
  })

  it("should record the change in the history, with the IBAN masked and never the API key", async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS", { bankAccount: BANK_ACCOUNT })
    const alice = await createAuthTest({ role: "superAdministrator" })

    // Act - When
    await updateBankSettingsTest({
      user: alice,
      associationId: cnamus.id,
      bankSettings: {
        bankAccount: { ...BANK_ACCOUNT, iban: BANK_ACCOUNT_KEHL.iban },
        sumupAccount: { ...SUMUP_ACCOUNT, apiKey: SUMUP_API_KEY },
      },
    })

    // Assert - Then
    const output = await getBankSettingsHistoryTest(alice, cnamus.id)
    const expected = new Set([
      {
        field: "bankAccountIBAN",
        oldValue: maskIBAN(BANK_ACCOUNT.iban),
        newValue: maskIBAN(BANK_ACCOUNT_KEHL.iban),
      },
      {
        field: "sumupAccountMerchantCode",
        oldValue: null,
        newValue: SUMUP_ACCOUNT.merchantCode,
      },
      { field: "sumupAccountApiKey", oldValue: null, newValue: SUMUP_API_KEY_MASKED },
    ])
    assert.deepEqual(output, expected)
  })

  it("should record that the SumUp API key changed, and nothing when it is kept or given again", async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS", {
      sumupAccount: { ...SUMUP_ACCOUNT, apiKey: SUMUP_API_KEY },
    })
    const alice = await createAuthTest({ role: "superAdministrator" })

    // Act - When
    for (const apiKey of [null, SUMUP_API_KEY, "sup_sk_other"]) {
      await updateBankSettingsTest({
        user: alice,
        associationId: cnamus.id,
        bankSettings: { bankAccount: null, sumupAccount: { ...SUMUP_ACCOUNT, apiKey } },
      })
    }

    // Assert - Then
    const output = await getBankSettingsHistoryTest(alice, cnamus.id)
    const expected = new Set([
      {
        field: "sumupAccountApiKey",
        oldValue: SUMUP_API_KEY_MASKED,
        newValue: SUMUP_API_KEY_MASKED,
      },
    ])
    assert.deepEqual(output, expected)
  })

  it('should return "NOT_FOUND" when the association does not exist', async () => {
    // Arrange - Given
    const alice = await createAuthTest({ role: "superAdministrator" })
    const associationId = crypto.randomUUIDv7()

    // Act - When
    const output = updateBankSettingsTest({
      user: alice,
      associationId,
      bankSettings: { bankAccount: null, sumupAccount: null },
    })

    // Assert - Then
    const expected = new ORPCError("NOT_FOUND", {
      message: `Association "${associationId}" does not exist.`,
    })
    await assert.rejects(output, expected)
  })
})
