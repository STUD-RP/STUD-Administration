import { call, ORPCError } from "@orpc/server"
import type { Association, AssociationUniqueField } from "@repo/models/Association"
import { ASSOCIATION_CNAMUS_MOCK } from "@repo/models/mock/Association"
import assert from "node:assert/strict"
import { describe, it } from "bun:test"
import type { ApiInputs, CreateAuthTestOutput } from "../../../_test/utils.ts"
import {
  createAssociationTest,
  createAuthTest,
  getHistoryTest,
  getTestContext,
} from "../../../_test/utils.ts"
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

const getAssociationNames = async (
  user: CreateAuthTestOutput,
): Promise<Array<Association["name"]>> => {
  const input: ApiInputs["association"]["search"] = {
    headers: { authorization: user.authorization },
    query: {},
  }
  const { items } = await call(apiRouter.association.search, input, {
    context: getTestContext(input.headers),
  })
  return items.map((association) => {
    return association.name
  })
}

const getConflictError = (fields: AssociationUniqueField[]): ORPCError<"CONFLICT", unknown> => {
  return new ORPCError("CONFLICT", {
    message: "Another association already uses these fields.",
    data: { fields },
  })
}

describe("association.create", () => {
  it('should return "UNAUTHORIZED" when no authorization header is provided', async () => {
    // Arrange - Given
    const input: ApiInputs["association"]["create"] = {
      body: { name: "CNAMUS", siret: null, address: null, bankAccount: null },
      headers: {},
    }
    const context = getTestContext(input.headers)

    // Act - When
    const output = call(apiRouter.association.create, input, { context })

    // Assert - Then
    const expected = new ORPCError("UNAUTHORIZED")
    await assert.rejects(output, expected)
  })

  it('should return "FORBIDDEN" to an association administrator, and create nothing', async () => {
    // Arrange - Given
    const adecaweb = await createAssociationTest("ADECAWEB")
    const alice = await createAuthTest({ associationIds: [adecaweb.id] })
    const bob = await createAuthTest({ role: "superAdministrator" })
    const input: ApiInputs["association"]["create"] = {
      body: { name: "CNAMUS", siret: null, address: null, bankAccount: null },
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    const output = call(apiRouter.association.create, input, { context })

    // Assert - Then
    const expected = new ORPCError("FORBIDDEN", {
      message: 'Only a "superAdministrator" creates associations.',
    })
    await assert.rejects(output, expected)
    const expectedNames = ["ADECAWEB"]
    assert.deepEqual(await getAssociationNames(bob), expectedNames)
  })

  it("should create an association with only a name", async () => {
    // Arrange - Given
    const alice = await createAuthTest({ role: "superAdministrator" })
    const input: ApiInputs["association"]["create"] = {
      body: { name: "CNAMUS", siret: null, address: null, bankAccount: null },
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    const { id } = await call(apiRouter.association.create, input, { context })

    // Assert - Then
    const output = await getAssociation(alice, id)
    const expected = { id, name: "CNAMUS", siret: null, address: null, bankAccount: null }
    assert.deepEqual(output, expected)
  })

  it("should create a complete association", async () => {
    // Arrange - Given
    const { name, siret, address, bankAccount } = ASSOCIATION_CNAMUS_MOCK
    const alice = await createAuthTest({ role: "superAdministrator" })
    const input: ApiInputs["association"]["create"] = {
      body: { name, siret, address, bankAccount },
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    const { id } = await call(apiRouter.association.create, input, { context })

    // Assert - Then
    const output = await getAssociation(alice, id)
    const expected = { id, name, siret, address, bankAccount }
    assert.deepEqual(output, expected)
  })

  it("should create an association that only super administrators manage until it is assigned", async () => {
    // Arrange - Given
    const adecaweb = await createAssociationTest("ADECAWEB")
    const alice = await createAuthTest({ role: "superAdministrator" })
    const bob = await createAuthTest({ role: "superAdministrator" })
    const carol = await createAuthTest({ associationIds: [adecaweb.id] })
    const input: ApiInputs["association"]["create"] = {
      body: { name: "CNAMUS", siret: null, address: null, bankAccount: null },
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    await call(apiRouter.association.create, input, { context })

    // Assert - Then
    const output = [await getAssociationNames(bob), await getAssociationNames(carol)]
    const expected = [["ADECAWEB", "CNAMUS"], ["ADECAWEB"]]
    assert.deepEqual(output, expected)
  })

  it("should create an association without a SIRET when another one has none either", async () => {
    // Arrange - Given
    await createAssociationTest("ADECAWEB")
    const alice = await createAuthTest({ role: "superAdministrator" })
    const input: ApiInputs["association"]["create"] = {
      body: { name: "CNAMUS", siret: null, address: null, bankAccount: null },
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    await call(apiRouter.association.create, input, { context })

    // Assert - Then
    const output = await getAssociationNames(alice)
    const expected = ["ADECAWEB", "CNAMUS"]
    assert.deepEqual(output, expected)
  })

  it('should return "BAD_REQUEST" for a null name, and create nothing', async () => {
    // Arrange - Given
    const alice = await createAuthTest({ role: "superAdministrator" })
    const input: ApiInputs["association"]["create"] = {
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
    const output = call(apiRouter.association.create, input, { context })

    // Assert - Then
    const expected = { code: "BAD_REQUEST" }
    await assert.rejects(output, expected)
    const expectedNames: string[] = []
    assert.deepEqual(await getAssociationNames(alice), expectedNames)
  })

  describe("when another association already uses the values", () => {
    const { siret } = ASSOCIATION_CNAMUS_MOCK

    it('should return "CONFLICT" with the name, and create nothing', async () => {
      // Arrange - Given
      await createAssociationTest("CNAMUS")
      const alice = await createAuthTest({ role: "superAdministrator" })
      const input: ApiInputs["association"]["create"] = {
        body: { name: "CNAMUS", siret, address: null, bankAccount: null },
        headers: { authorization: alice.authorization },
      }
      const context = getTestContext(input.headers)

      // Act - When
      const output = call(apiRouter.association.create, input, { context })

      // Assert - Then
      const expected = getConflictError(["name"])
      await assert.rejects(output, expected)
      const expectedNames = ["CNAMUS"]
      assert.deepEqual(await getAssociationNames(alice), expectedNames)
    })

    it('should return "CONFLICT" with the SIRET', async () => {
      // Arrange - Given
      await createAssociationTest("CNAMUS", { siret })
      const alice = await createAuthTest({ role: "superAdministrator" })
      const input: ApiInputs["association"]["create"] = {
        body: { name: "CNAMUS Strasbourg", siret, address: null, bankAccount: null },
        headers: { authorization: alice.authorization },
      }
      const context = getTestContext(input.headers)

      // Act - When
      const output = call(apiRouter.association.create, input, { context })

      // Assert - Then
      const expected = getConflictError(["siret"])
      await assert.rejects(output, expected)
    })

    it('should return "CONFLICT" with both, used by two different associations', async () => {
      // Arrange - Given
      await createAssociationTest("CNAMUS", { siret })
      await createAssociationTest("ADECAWEB")
      const alice = await createAuthTest({ role: "superAdministrator" })
      const input: ApiInputs["association"]["create"] = {
        body: { name: "ADECAWEB", siret, address: null, bankAccount: null },
        headers: { authorization: alice.authorization },
      }
      const context = getTestContext(input.headers)

      // Act - When
      const output = call(apiRouter.association.create, input, { context })

      // Assert - Then
      const expected = getConflictError(["name", "siret"])
      await assert.rejects(output, expected)
    })

    it('should create one association and return "CONFLICT" to the other when two users create the same one at the same instant', async () => {
      // Arrange - Given
      const alice = await createAuthTest({ role: "superAdministrator" })
      const bob = await createAuthTest({ role: "superAdministrator" })
      const inputs = [alice, bob].map((user): ApiInputs["association"]["create"] => {
        return {
          body: { name: "CNAMUS", siret, address: null, bankAccount: null },
          headers: { authorization: user.authorization },
        }
      })

      // Act - When
      const creations = await Promise.allSettled(
        inputs.map(async (input) => {
          return await call(apiRouter.association.create, input, {
            context: getTestContext(input.headers),
          })
        }),
      )

      // Assert - Then
      const output = creations.flatMap((creation) => {
        return creation.status === "rejected" ? [creation.reason as unknown] : []
      })
      const expected = [getConflictError(["name", "siret"])]
      assert.deepEqual(output, expected)
      const expectedNames = ["CNAMUS"]
      assert.deepEqual(await getAssociationNames(alice), expectedNames)
    })
  })

  it("should record the creation in the history of the association", async () => {
    // Arrange - Given
    const alice = await createAuthTest({ role: "superAdministrator" })
    const input: ApiInputs["association"]["create"] = {
      body: { name: "CNAMUS", siret: null, address: null, bankAccount: null },
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    const { id } = await call(apiRouter.association.create, input, { context })

    // Assert - Then
    const output = await getHistoryTest({
      superAdministrator: alice,
      entityTable: "Association",
      entityId: id,
    })
    const expected = [
      { action: "create", field: null, oldValue: null, newValue: null, modifiedBy: alice.userId },
    ]
    assert.deepEqual(output, expected)
  })
})
