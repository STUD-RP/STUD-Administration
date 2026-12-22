import { call, ORPCError } from "@orpc/server"
import type {
  Association,
  AssociationAddress,
  AssociationEditable,
  AssociationUniqueField,
} from "@repo/models/Association"
import { ASSOCIATION_NAME_MIN_LENGTH, AssociationAddressZod } from "@repo/models/Association"
import {
  ASSOCIATION_ADECAWEB_MOCK,
  ASSOCIATION_CNAMUS_BANK_SETTINGS_MOCK,
  ASSOCIATION_CNAMUS_MOCK,
} from "@repo/models/mock/Association"
import crypto from "node:crypto"
import assert from "node:assert/strict"
import { describe, it } from "bun:test"
import type { ApiInputs, CreateAuthTestOutput } from "../../../_test/utils.ts"
import {
  ASSOCIATION_EDITABLE_TEST,
  createAssociationTest,
  createAuthTest,
  getHistoryTest,
  getTestContext,
  runQueuedJobsTest,
  unassignAssociationsDuringTest,
} from "../../../_test/utils.ts"
import { GatewayFakeClient } from "../../../tools/gatewayClient/GatewayFakeClient.ts"
import { apiRouter } from "../../router.ts"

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
      body: { ...ASSOCIATION_EDITABLE_TEST, name: "CNAMUS 2" },
      headers: {},
    }
    const context = getTestContext(input.headers)

    // Act - When
    const output = call(apiRouter.association.update, input, { context })

    // Assert - Then
    const expected = new ORPCError("UNAUTHORIZED")
    await assert.rejects(output, expected)
  })

  it("should update every editable field of any association for a super administrator", async () => {
    // Arrange - Given
    const { siret, address } = ASSOCIATION_CNAMUS_MOCK
    const cnamus = await createAssociationTest("CNAMUS", { siret, address })
    const alice = await createAuthTest({ role: "superAdministrator" })
    const { logoUrl, primaryColor, overdraftLimit, membershipFee } = ASSOCIATION_ADECAWEB_MOCK
    const association = {
      name: "CNAMUS Strasbourg",
      siret: ASSOCIATION_ADECAWEB_MOCK.siret,
      address: ASSOCIATION_ADECAWEB_MOCK.address,
      logoUrl,
      primaryColor,
      defaultVatRate: 0.055,
      overdraftLimit,
      membershipFee,
    } as const satisfies AssociationEditable
    const input: ApiInputs["association"]["update"] = {
      params: { id: cnamus.id },
      body: { ...association, siret: "539 402 131 00004" },
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)
    const associationBefore = await getAssociation(alice, cnamus.id)

    // Act - When
    await call(apiRouter.association.update, input, { context })

    // Assert - Then
    const output = await getAssociation(alice, cnamus.id)
    const expected = { ...associationBefore, ...association }
    assert.deepEqual(output, expected)
  })

  it("should ignore the slug and the subscription sent by an association administrator", async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const alice = await createAuthTest({ associationIds: [cnamus.id] })
    const association = await getAssociation(alice, cnamus.id)
    const input: ApiInputs["association"]["update"] = {
      params: { id: cnamus.id },
      body: {
        ...association,
        slug: "renamed",
        status: "suspended",
        commissionRate: 0,
        hostingFee: { cents: 0, currency: "EUR" },
      } as AssociationEditable,
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    await call(apiRouter.association.update, input, { context })

    // Assert - Then
    const output = await getAssociation(alice, cnamus.id)
    const expected = association
    assert.deepEqual(output, expected)
  })

  it("should update an association assigned to an association administrator, and no other", async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const adecaweb = await createAssociationTest("ADECAWEB")
    const alice = await createAuthTest({ associationIds: [cnamus.id, adecaweb.id] })
    const input: ApiInputs["association"]["update"] = {
      params: { id: cnamus.id },
      body: { ...ASSOCIATION_EDITABLE_TEST, name: "CNAMUS Strasbourg" },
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
      body: { ...ASSOCIATION_EDITABLE_TEST, name: "Renamed" },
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
      body: { ...ASSOCIATION_EDITABLE_TEST, name: "Renamed" },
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
      body: ASSOCIATION_EDITABLE_TEST,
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

  it("should leave the bank settings of the association untouched", async () => {
    // Arrange - Given
    const { bankAccount, sumupAccount } = ASSOCIATION_CNAMUS_BANK_SETTINGS_MOCK
    const cnamus = await createAssociationTest("CNAMUS", {
      bankAccount,
      sumupAccount: { ...sumupAccount, apiKey: "sup_sk_test" },
    })
    const alice = await createAuthTest({ role: "superAdministrator" })
    const headers = { authorization: alice.authorization }
    const context = getTestContext(headers)
    const params = { id: cnamus.id }

    // Act - When
    await call(
      apiRouter.association.update,
      { params, body: ASSOCIATION_EDITABLE_TEST, headers },
      { context },
    )

    // Assert - Then
    const output = await call(
      apiRouter.association.getBankSettings,
      { params, headers },
      { context },
    )
    const expected = ASSOCIATION_CNAMUS_BANK_SETTINGS_MOCK
    assert.deepEqual(output, expected)
  })

  for (const [field, value] of [
    ["defaultVatRate", 1.01],
    ["defaultVatRate", -0.01],
    ["primaryColor", "red"],
    ["logoUrl", "javascript:alert(1)"],
    ["overdraftLimit", { cents: -1, currency: "EUR" }],
    ["membershipFee", { cents: 0.5, currency: "EUR" }],
  ] as const) {
    it(`should return "BAD_REQUEST" for ${JSON.stringify(value)} as "${field}"`, async () => {
      // Arrange - Given
      const cnamus = await createAssociationTest("CNAMUS")
      const alice = await createAuthTest({ associationIds: [cnamus.id] })
      const input: ApiInputs["association"]["update"] = {
        params: { id: cnamus.id },
        body: { ...ASSOCIATION_EDITABLE_TEST, [field]: value },
        headers: { authorization: alice.authorization },
      }
      const context = getTestContext(input.headers)

      // Act - When
      const output = call(apiRouter.association.update, input, { context })

      // Assert - Then
      const expected = { code: "BAD_REQUEST" }
      await assert.rejects(output, expected)
    })
  }

  it("should remove the SIRET of an association", async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS", { siret: ASSOCIATION_CNAMUS_MOCK.siret })
    const alice = await createAuthTest({ associationIds: [cnamus.id] })
    const input: ApiInputs["association"]["update"] = {
      params: { id: cnamus.id },
      body: ASSOCIATION_EDITABLE_TEST,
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
      body: { ...ASSOCIATION_EDITABLE_TEST, siret, address },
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
          body: { ...ASSOCIATION_EDITABLE_TEST, address: addressPartial },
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
      body: { ...ASSOCIATION_EDITABLE_TEST, siret },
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
      body: { ...ASSOCIATION_EDITABLE_TEST, name: "CNAMUS Strasbourg" },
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
      body: { ...ASSOCIATION_EDITABLE_TEST, name: null as unknown as Association["name"] },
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
        ...ASSOCIATION_EDITABLE_TEST,
        name: "CNAMUS".slice(0, ASSOCIATION_NAME_MIN_LENGTH - 1),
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
          ...ASSOCIATION_EDITABLE_TEST,
          name: "ADECAWEB",
          siret: ASSOCIATION_CNAMUS_MOCK.siret,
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
        body: { ...ASSOCIATION_EDITABLE_TEST, siret },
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
        body: { ...ASSOCIATION_EDITABLE_TEST, name: "BDE Horizon", siret },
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
    const { siret, address, overdraftLimit } = ASSOCIATION_CNAMUS_MOCK
    const membershipFee = { cents: 10_00, currency: "EUR" } as const
    const membershipFeeUpdated = { cents: 11_00, currency: "EUR" } as const
    const cnamus = await createAssociationTest("CNAMUS", {
      siret,
      address,
      overdraftLimit,
      membershipFee,
    })
    const alice = await createAuthTest({ role: "superAdministrator" })
    const bob = await createAuthTest({ associationIds: [cnamus.id] })
    const input: ApiInputs["association"]["update"] = {
      params: { id: cnamus.id },
      body: {
        ...ASSOCIATION_EDITABLE_TEST,
        address: { ...address, city: "Strasbourg" },
        primaryColor: "#0B5FFF",
        defaultVatRate: 0.2,
        overdraftLimit,
        membershipFee: membershipFeeUpdated,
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
      { ...change, field: "primaryColor", oldValue: null, newValue: "#0B5FFF" },
      { ...change, field: "defaultVatRate", oldValue: 0, newValue: 0.2 },
      {
        ...change,
        field: "membershipFee",
        oldValue: membershipFee,
        newValue: membershipFeeUpdated,
      },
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
      body: { ...ASSOCIATION_EDITABLE_TEST, name: adecaweb.name },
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

  for (const [description, changes, expectedTypes] of [
    ["the name", { name: "CNAMUS 2" }, ["association.updated"]],
    ["the branding", { primaryColor: "#0B5FFF" }, ["association.updated"]],
    ["only the SIRET, which the other services do not know", { siret: "77567227100001" }, []],
    ["nothing", {}, []],
  ] as const) {
    it(`should publish ${expectedTypes.length} events to the other services when the update changes ${description}`, async () => {
      // Arrange - Given
      const gatewayFakeClient = GatewayFakeClient.fake()
      const cnamus = await createAssociationTest("CNAMUS")
      const alice = await createAuthTest({ associationIds: [cnamus.id] })
      const input: ApiInputs["association"]["update"] = {
        params: { id: cnamus.id },
        body: { ...ASSOCIATION_EDITABLE_TEST, ...changes },
        headers: { authorization: alice.authorization },
      }
      const context = getTestContext(input.headers)

      // Act - When
      await call(apiRouter.association.update, input, { context })
      await runQueuedJobsTest()

      // Assert - Then
      const output = gatewayFakeClient.getPublishedEvents().map((event) => {
        return event.type
      })
      const expected = expectedTypes
      assert.deepEqual(output, expected)
    })
  }

  it("should publish only the creation, with the updated fields, when the other services do not know the association yet", async () => {
    // Arrange - Given
    const gatewayFakeClient = GatewayFakeClient.fake()
    const alice = await createAuthTest({ role: "superAdministrator" })
    const headers = { authorization: alice.authorization }
    const context = getTestContext(headers)
    const { id } = await call(
      apiRouter.association.create,
      { body: { ...ASSOCIATION_EDITABLE_TEST, slug: "cnamus" }, headers },
      { context },
    )
    const input: ApiInputs["association"]["update"] = {
      params: { id },
      body: { ...ASSOCIATION_EDITABLE_TEST, name: "CNAMUS 2" },
      headers,
    }

    // Act - When
    await call(apiRouter.association.update, input, { context })
    await runQueuedJobsTest()

    // Assert - Then
    const output = gatewayFakeClient.getPublishedEvents().map(({ type, data }) => {
      const displayName = "displayName" in data ? data.displayName : null
      return { type, displayName }
    })
    const expected: typeof output = [{ type: "association.created", displayName: "CNAMUS 2" }]
    assert.deepEqual(output, expected)
  })

  it('should return "BAD_REQUEST" for a name with a NUL character', async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const alice = await createAuthTest({ role: "superAdministrator" })
    const input: ApiInputs["association"]["update"] = {
      params: { id: cnamus.id },
      body: { ...ASSOCIATION_EDITABLE_TEST, name: "CNAMUS\0" },
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    const output = call(apiRouter.association.update, input, { context })

    // Assert - Then
    const expected = { code: "BAD_REQUEST" }
    await assert.rejects(output, expected)
  })
})
