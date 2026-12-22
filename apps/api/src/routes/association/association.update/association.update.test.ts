import { call, ORPCError } from "@orpc/server"
import type {
  Association,
  AssociationAddress,
  AssociationBankAccount,
  AssociationUniqueField,
} from "@repo/models/Association"
import {
  ASSOCIATION_NAME_MIN_LENGTH,
  AssociationAddressZod,
  AssociationBankAccountZod,
} from "@repo/models/Association"
import { ASSOCIATION_ADECAWEB_MOCK, ASSOCIATION_CNAMUS_MOCK } from "@repo/models/mock/Association"
import crypto from "node:crypto"
import assert from "node:assert/strict"
import { describe, it } from "bun:test"
import type { ApiInputs, CreateAuthTestOutput } from "../../../_test/utils.ts"
import {
  createAssociationTest,
  createAuthTest,
  getHistoryTest,
  getTestContext,
  unassignAssociationsDuringTest,
} from "../../../_test/utils.ts"
import { apiRouter } from "../../router.ts"

const BANK_ACCOUNT_KEHL = {
  holderName: "Amicale des Ingénieurs du Rhin",
  iban: "DE32664513460012345678",
  bic: "SOLADES1KEL",
} as const satisfies AssociationBankAccount

const getAssociation = async (
  user: CreateAuthTestOutput,
  associationId: Association["id"],
): Promise<Association> => {
  const input: ApiInputs["association"]["get"] = {
    params: { id: associationId },
    headers: { authorization: user.authorization },
  }
  return await call(apiRouter.association.get, input, { context: getTestContext(input.headers) })
}

const getConflictError = (fields: AssociationUniqueField[]): ORPCError<"CONFLICT", unknown> => {
  return new ORPCError("CONFLICT", {
    message: "Another association already uses these fields.",
    data: { fields },
  })
}

describe("association.update", () => {
  it('should return "UNAUTHORIZED" when no authorization header is provided', async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const input: ApiInputs["association"]["update"] = {
      params: { id: cnamus.id },
      body: { name: "CNAMUS 2", siret: null, address: null, bankAccount: null },
      headers: {},
    }
    const context = getTestContext(input.headers)

    // Act - When
    const output = call(apiRouter.association.update, input, { context })

    // Assert - Then
    const expected = new ORPCError("UNAUTHORIZED")
    await assert.rejects(output, expected)
  })

  it("should update every field of any association for a super administrator", async () => {
    // Arrange - Given
    const { siret, address, bankAccount } = ASSOCIATION_CNAMUS_MOCK
    const cnamus = await createAssociationTest("CNAMUS", { siret, address, bankAccount })
    const alice = await createAuthTest({ role: "superAdministrator" })
    const input: ApiInputs["association"]["update"] = {
      params: { id: cnamus.id },
      body: {
        name: "CNAMUS Strasbourg",
        siret: "539 402 131 00004",
        address: ASSOCIATION_ADECAWEB_MOCK.address,
        bankAccount: { ...BANK_ACCOUNT_KEHL, iban: "de32 6645 1346 0012 3456 78" },
      },
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    await call(apiRouter.association.update, input, { context })

    // Assert - Then
    const output = await getAssociation(alice, cnamus.id)
    const expected = {
      id: cnamus.id,
      name: "CNAMUS Strasbourg",
      siret: "53940213100004",
      address: ASSOCIATION_ADECAWEB_MOCK.address,
      bankAccount: BANK_ACCOUNT_KEHL,
    }
    assert.deepEqual(output, expected)
  })

  it("should update an association assigned to an association administrator, and no other", async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const adecaweb = await createAssociationTest("ADECAWEB")
    const alice = await createAuthTest({ associationIds: [cnamus.id, adecaweb.id] })
    const input: ApiInputs["association"]["update"] = {
      params: { id: cnamus.id },
      body: { name: "CNAMUS Strasbourg", siret: null, address: null, bankAccount: null },
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    await call(apiRouter.association.update, input, { context })

    // Assert - Then
    const output = [
      (await getAssociation(alice, cnamus.id)).name,
      (await getAssociation(alice, adecaweb.id)).name,
    ]
    const expected = ["CNAMUS Strasbourg", "ADECAWEB"]
    assert.deepEqual(output, expected)
  })

  it('should return "NOT_FOUND" to an association administrator for an association only assigned to another user, and update nothing', async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const adecaweb = await createAssociationTest("ADECAWEB")
    const alice = await createAuthTest({ associationIds: [cnamus.id] })
    const bob = await createAuthTest({ associationIds: [adecaweb.id] })
    const input: ApiInputs["association"]["update"] = {
      params: { id: adecaweb.id },
      body: { name: "Renamed", siret: null, address: null, bankAccount: null },
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    const output = call(apiRouter.association.update, input, { context })

    // Assert - Then
    const expected = new ORPCError("NOT_FOUND", {
      message: `Association "${adecaweb.id}" does not exist.`,
    })
    await assert.rejects(output, expected)
    const expectedName = "ADECAWEB"
    assert.strictEqual((await getAssociation(bob, adecaweb.id)).name, expectedName)
  })

  it('should return "NOT_FOUND" when the association is unassigned from the user while they update it', async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const alice = await createAuthTest({ role: "superAdministrator" })
    const bob = await createAuthTest({ associationIds: [cnamus.id] })
    const input: ApiInputs["association"]["update"] = {
      params: { id: cnamus.id },
      body: { name: "Renamed", siret: null, address: null, bankAccount: null },
      headers: { authorization: bob.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    const output = await unassignAssociationsDuringTest({
      userId: bob.userId,
      request: async () => {
        await call(apiRouter.association.update, input, { context })
      },
    })

    // Assert - Then
    const expected = {
      status: "rejected",
      reason: new ORPCError("NOT_FOUND", {
        message: `Association "${cnamus.id}" does not exist.`,
      }),
    }
    assert.deepEqual(output, expected)
    const expectedName = "CNAMUS"
    assert.strictEqual((await getAssociation(alice, cnamus.id)).name, expectedName)
  })

  it('should return "NOT_FOUND" when the association does not exist', async () => {
    // Arrange - Given
    const alice = await createAuthTest({ role: "superAdministrator" })
    const associationId = crypto.randomUUIDv7()
    const input: ApiInputs["association"]["update"] = {
      params: { id: associationId },
      body: { name: "CNAMUS", siret: null, address: null, bankAccount: null },
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    const output = call(apiRouter.association.update, input, { context })

    // Assert - Then
    const expected = new ORPCError("NOT_FOUND", {
      message: `Association "${associationId}" does not exist.`,
    })
    await assert.rejects(output, expected)
  })

  it("should remove the SIRET of an association", async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS", { siret: ASSOCIATION_CNAMUS_MOCK.siret })
    const alice = await createAuthTest({ associationIds: [cnamus.id] })
    const input: ApiInputs["association"]["update"] = {
      params: { id: cnamus.id },
      body: { name: "CNAMUS", siret: null, address: null, bankAccount: null },
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    await call(apiRouter.association.update, input, { context })

    // Assert - Then
    const output = (await getAssociation(alice, cnamus.id)).siret
    const expected = null
    assert.strictEqual(output, expected)
  })

  it("should set the address of an association without one, outside France with a SIRET", async () => {
    // Arrange - Given
    const { siret } = ASSOCIATION_CNAMUS_MOCK
    const cnamus = await createAssociationTest("CNAMUS", { siret })
    const alice = await createAuthTest({ associationIds: [cnamus.id] })
    const address = {
      street: "12 Hauptstraße",
      zipCode: "77694",
      city: "Kehl",
      countryISO: "DE",
    } as const satisfies Association["address"]
    const input: ApiInputs["association"]["update"] = {
      params: { id: cnamus.id },
      body: { name: "CNAMUS", siret, address, bankAccount: null },
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    await call(apiRouter.association.update, input, { context })

    // Assert - Then
    const output = (await getAssociation(alice, cnamus.id)).address
    const expected = address
    assert.deepEqual(output, expected)
  })

  it("should remove the address of an association, and leave its bank account untouched", async () => {
    // Arrange - Given
    const { address, bankAccount } = ASSOCIATION_CNAMUS_MOCK
    const cnamus = await createAssociationTest("CNAMUS", { address, bankAccount })
    const alice = await createAuthTest({ associationIds: [cnamus.id] })
    const input: ApiInputs["association"]["update"] = {
      params: { id: cnamus.id },
      body: { name: "CNAMUS", siret: null, address: null, bankAccount },
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    await call(apiRouter.association.update, input, { context })

    // Assert - Then
    const association = await getAssociation(alice, cnamus.id)
    const output = { address: association.address, bankAccount: association.bankAccount }
    const expected = { address: null, bankAccount }
    assert.deepEqual(output, expected)
  })

  it("should set the bank account of an association without one, for an association administrator", async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const alice = await createAuthTest({ associationIds: [cnamus.id] })
    const input: ApiInputs["association"]["update"] = {
      params: { id: cnamus.id },
      body: { name: "CNAMUS", siret: null, address: null, bankAccount: BANK_ACCOUNT_KEHL },
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    await call(apiRouter.association.update, input, { context })

    // Assert - Then
    const output = (await getAssociation(alice, cnamus.id)).bankAccount
    const expected = BANK_ACCOUNT_KEHL
    assert.deepEqual(output, expected)
  })

  it("should change the bank account of an association, with an IBAN and a BIC of different countries", async () => {
    // Arrange - Given
    const { bankAccount } = ASSOCIATION_CNAMUS_MOCK
    const cnamus = await createAssociationTest("CNAMUS", { bankAccount })
    const alice = await createAuthTest({ associationIds: [cnamus.id] })
    const bankAccountChanged = { ...bankAccount, iban: BANK_ACCOUNT_KEHL.iban }
    const input: ApiInputs["association"]["update"] = {
      params: { id: cnamus.id },
      body: { name: "CNAMUS", siret: null, address: null, bankAccount: bankAccountChanged },
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    await call(apiRouter.association.update, input, { context })

    // Assert - Then
    const output = (await getAssociation(alice, cnamus.id)).bankAccount
    const expected = bankAccountChanged
    assert.deepEqual(output, expected)
  })

  it("should remove the bank account of an association, and leave its address untouched", async () => {
    // Arrange - Given
    const { address, bankAccount } = ASSOCIATION_CNAMUS_MOCK
    const cnamus = await createAssociationTest("CNAMUS", { address, bankAccount })
    const alice = await createAuthTest({ associationIds: [cnamus.id] })
    const input: ApiInputs["association"]["update"] = {
      params: { id: cnamus.id },
      body: { name: "CNAMUS", siret: null, address, bankAccount: null },
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    await call(apiRouter.association.update, input, { context })

    // Assert - Then
    const association = await getAssociation(alice, cnamus.id)
    const output = { address: association.address, bankAccount: association.bankAccount }
    const expected = { address, bankAccount: null }
    assert.deepEqual(output, expected)
  })

  for (const field of Object.keys(AssociationBankAccountZod)) {
    for (const [description, value] of [
      ["an empty", ""],
      ["a null", null],
      ["a missing", undefined],
    ] as const) {
      it(`should return "BAD_REQUEST" for a bank account with ${description} "${field}", and update nothing`, async () => {
        // Arrange - Given
        const { bankAccount } = ASSOCIATION_CNAMUS_MOCK
        const cnamus = await createAssociationTest("CNAMUS", { bankAccount })
        const alice = await createAuthTest({ associationIds: [cnamus.id] })
        const bankAccountPartial = {
          ...BANK_ACCOUNT_KEHL,
          [field]: value,
        } as AssociationBankAccount
        const input: ApiInputs["association"]["update"] = {
          params: { id: cnamus.id },
          body: { name: "CNAMUS", siret: null, address: null, bankAccount: bankAccountPartial },
          headers: { authorization: alice.authorization },
        }
        const context = getTestContext(input.headers)

        // Act - When
        const output = call(apiRouter.association.update, input, { context })

        // Assert - Then
        const expected = { code: "BAD_REQUEST" }
        await assert.rejects(output, expected)
        const outputBankAccount = (await getAssociation(alice, cnamus.id)).bankAccount
        const expectedBankAccount = bankAccount
        assert.deepEqual(outputBankAccount, expectedBankAccount)
      })
    }
  }

  for (const field of Object.keys(AssociationAddressZod)) {
    for (const [description, value] of [
      ["an empty", ""],
      ["a null", null],
      ["a missing", undefined],
    ] as const) {
      it(`should return "BAD_REQUEST" for an address with ${description} "${field}", and update nothing`, async () => {
        // Arrange - Given
        const { address } = ASSOCIATION_CNAMUS_MOCK
        const cnamus = await createAssociationTest("CNAMUS", { address })
        const alice = await createAuthTest({ associationIds: [cnamus.id] })
        const addressPartial = {
          ...ASSOCIATION_ADECAWEB_MOCK.address,
          [field]: value,
        } as AssociationAddress
        const input: ApiInputs["association"]["update"] = {
          params: { id: cnamus.id },
          body: { name: "CNAMUS", siret: null, address: addressPartial, bankAccount: null },
          headers: { authorization: alice.authorization },
        }
        const context = getTestContext(input.headers)

        // Act - When
        const output = call(apiRouter.association.update, input, { context })

        // Assert - Then
        const expected = { code: "BAD_REQUEST" }
        await assert.rejects(output, expected)
        const outputAddress = (await getAssociation(alice, cnamus.id)).address
        const expectedAddress = address
        assert.deepEqual(outputAddress, expectedAddress)
      })
    }
  }

  it("should accept the unchanged name and SIRET of the association", async () => {
    // Arrange - Given
    const { siret } = ASSOCIATION_CNAMUS_MOCK
    const cnamus = await createAssociationTest("CNAMUS", { siret })
    const alice = await createAuthTest({ associationIds: [cnamus.id] })
    const input: ApiInputs["association"]["update"] = {
      params: { id: cnamus.id },
      body: { name: "CNAMUS", siret, address: null, bankAccount: null },
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    await call(apiRouter.association.update, input, { context })

    // Assert - Then
    const { name: outputName, siret: outputSIRET } = await getAssociation(alice, cnamus.id)
    const expected = { name: "CNAMUS", siret }
    assert.deepEqual({ name: outputName, siret: outputSIRET }, expected)
  })

  it("should accept an association without a SIRET when another one has none either", async () => {
    // Arrange - Given
    await createAssociationTest("ADECAWEB")
    const cnamus = await createAssociationTest("CNAMUS")
    const alice = await createAuthTest({ role: "superAdministrator" })
    const input: ApiInputs["association"]["update"] = {
      params: { id: cnamus.id },
      body: { name: "CNAMUS Strasbourg", siret: null, address: null, bankAccount: null },
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    await call(apiRouter.association.update, input, { context })

    // Assert - Then
    const output = (await getAssociation(alice, cnamus.id)).name
    const expected = "CNAMUS Strasbourg"
    assert.strictEqual(output, expected)
  })

  it('should return "BAD_REQUEST" for a null name, and update nothing', async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const alice = await createAuthTest({ role: "superAdministrator" })
    const input: ApiInputs["association"]["update"] = {
      params: { id: cnamus.id },
      body: {
        name: null as unknown as Association["name"],
        siret: null,
        address: null,
        bankAccount: null,
      },
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    const output = call(apiRouter.association.update, input, { context })

    // Assert - Then
    const expected = { code: "BAD_REQUEST" }
    await assert.rejects(output, expected)
    const expectedName = "CNAMUS"
    assert.strictEqual((await getAssociation(alice, cnamus.id)).name, expectedName)
  })

  it('should return "BAD_REQUEST" for a name shorter than the minimum length', async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const alice = await createAuthTest({ role: "superAdministrator" })
    const input: ApiInputs["association"]["update"] = {
      params: { id: cnamus.id },
      body: {
        name: "CNAMUS".slice(0, ASSOCIATION_NAME_MIN_LENGTH - 1),
        siret: null,
        address: null,
        bankAccount: null,
      },
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    const output = call(apiRouter.association.update, input, { context })

    // Assert - Then
    const expected = { code: "BAD_REQUEST" }
    await assert.rejects(output, expected)
  })

  describe("when another association already uses the values", () => {
    const { siret } = ASSOCIATION_ADECAWEB_MOCK

    it('should return "CONFLICT" with the name, and update nothing', async () => {
      // Arrange - Given
      await createAssociationTest("ADECAWEB", { siret })
      const cnamus = await createAssociationTest("CNAMUS")
      const alice = await createAuthTest({ associationIds: [cnamus.id] })
      const input: ApiInputs["association"]["update"] = {
        params: { id: cnamus.id },
        body: {
          name: "ADECAWEB",
          siret: ASSOCIATION_CNAMUS_MOCK.siret,
          address: null,
          bankAccount: null,
        },
        headers: { authorization: alice.authorization },
      }
      const context = getTestContext(input.headers)

      // Act - When
      const output = call(apiRouter.association.update, input, { context })

      // Assert - Then
      const expected = getConflictError(["name"])
      await assert.rejects(output, expected)
      const { name, siret: siretUnchanged } = await getAssociation(alice, cnamus.id)
      const expectedAssociation = { name: "CNAMUS", siret: null }
      assert.deepEqual({ name, siret: siretUnchanged }, expectedAssociation)
    })

    it('should return "CONFLICT" with the SIRET', async () => {
      // Arrange - Given
      await createAssociationTest("ADECAWEB", { siret })
      const cnamus = await createAssociationTest("CNAMUS")
      const alice = await createAuthTest({ associationIds: [cnamus.id] })
      const input: ApiInputs["association"]["update"] = {
        params: { id: cnamus.id },
        body: { name: "CNAMUS", siret, address: null, bankAccount: null },
        headers: { authorization: alice.authorization },
      }
      const context = getTestContext(input.headers)

      // Act - When
      const output = call(apiRouter.association.update, input, { context })

      // Assert - Then
      const expected = getConflictError(["siret"])
      await assert.rejects(output, expected)
    })

    it('should return "CONFLICT" with both, used by two different associations', async () => {
      // Arrange - Given
      await createAssociationTest("ADECAWEB", { siret })
      await createAssociationTest("BDE Horizon")
      const cnamus = await createAssociationTest("CNAMUS")
      const alice = await createAuthTest({ role: "superAdministrator" })
      const input: ApiInputs["association"]["update"] = {
        params: { id: cnamus.id },
        body: { name: "BDE Horizon", siret, address: null, bankAccount: null },
        headers: { authorization: alice.authorization },
      }
      const context = getTestContext(input.headers)

      // Act - When
      const output = call(apiRouter.association.update, input, { context })

      // Assert - Then
      const expected = getConflictError(["name", "siret"])
      await assert.rejects(output, expected)
    })
  })

  it("should record only the fields that changed in the history of the association", async () => {
    // Arrange - Given
    const { siret, address, bankAccount } = ASSOCIATION_CNAMUS_MOCK
    const cnamus = await createAssociationTest("CNAMUS", { siret, address })
    const alice = await createAuthTest({ role: "superAdministrator" })
    const bob = await createAuthTest({ associationIds: [cnamus.id] })
    const input: ApiInputs["association"]["update"] = {
      params: { id: cnamus.id },
      body: {
        name: "CNAMUS",
        siret: null,
        address: { ...address, city: "Strasbourg" },
        bankAccount,
      },
      headers: { authorization: bob.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    await call(apiRouter.association.update, input, { context })

    // Assert - Then
    const history = await getHistoryTest({
      superAdministrator: alice,
      entityTable: "Association",
      entityId: cnamus.id,
    })
    const output = new Set(history)
    const change = { action: "update", modifiedBy: bob.userId }
    const expected = new Set([
      { ...change, field: "siret", oldValue: siret, newValue: null },
      { ...change, field: "addressCity", oldValue: address.city, newValue: "Strasbourg" },
      {
        ...change,
        field: "bankAccountHolderName",
        oldValue: null,
        newValue: bankAccount.holderName,
      },
      { ...change, field: "bankAccountIBAN", oldValue: null, newValue: bankAccount.iban },
      { ...change, field: "bankAccountBIC", oldValue: null, newValue: bankAccount.bic },
    ])
    assert.deepEqual(output, expected)
  })

  it("should record nothing in the history when the update is refused", async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const adecaweb = await createAssociationTest("ADECAWEB")
    const alice = await createAuthTest({ role: "superAdministrator" })
    const input: ApiInputs["association"]["update"] = {
      params: { id: cnamus.id },
      body: { name: adecaweb.name, siret: null, address: null, bankAccount: null },
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    const output = call(apiRouter.association.update, input, { context })

    // Assert - Then
    await assert.rejects(output, getConflictError(["name"]))
    const history = await getHistoryTest({
      superAdministrator: alice,
      entityTable: "Association",
      entityId: cnamus.id,
    })
    const expected: typeof history = []
    assert.deepEqual(history, expected)
  })
})
