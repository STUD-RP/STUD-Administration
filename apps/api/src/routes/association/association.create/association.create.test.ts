import { call, ORPCError } from "@orpc/server"
import type {
  Association,
  AssociationCreate,
  AssociationUniqueField,
} from "@repo/models/Association"
import { ASSOCIATION_SLUG_MAX_LENGTH } from "@repo/models/Association"
import { ASSOCIATION_CNAMUS_MOCK } from "@repo/models/mock/Association"
import assert from "node:assert/strict"
import { describe, it } from "bun:test"
import type { ApiInputs, CreateAuthTestOutput } from "../../../_test/utils.ts"
import {
  ASSOCIATION_EDITABLE_TEST,
  ASSOCIATION_SUBSCRIPTION_TEST,
  createAssociationTest,
  createAuthTest,
  createJobTest,
  getHistoryTest,
  getKeycloakTest,
  getTestContext,
  runQueuedJobsTest,
} from "../../../_test/utils.ts"
import { CreateAssociationGroupsJob } from "../../../jobs/CreateAssociationGroupsJob.ts"
import { GatewayFakeClient } from "../../../tools/gatewayClient/GatewayFakeClient.ts"
import { apiRouter } from "../../router.ts"

const ASSOCIATION_CREATE_TEST = {
  ...ASSOCIATION_EDITABLE_TEST,
  slug: "cnamus",
} as const satisfies AssociationCreate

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
      body: ASSOCIATION_CREATE_TEST,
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
      body: ASSOCIATION_CREATE_TEST,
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

  it("should create an active association with only a name and a slug, under the default subscription", async () => {
    // Arrange - Given
    const alice = await createAuthTest({ role: "superAdministrator" })
    const input: ApiInputs["association"]["create"] = {
      body: ASSOCIATION_CREATE_TEST,
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    const { id } = await call(apiRouter.association.create, input, { context })

    // Assert - Then
    const output = await getAssociation(alice, id)
    const expected = {
      ...ASSOCIATION_CREATE_TEST,
      ...ASSOCIATION_SUBSCRIPTION_TEST,
      id,
    }
    assert.deepEqual(output, expected)
  })

  it("should create a complete association", async () => {
    // Arrange - Given
    const {
      id: _id,
      status,
      commissionRate,
      hostingFee,
      ...associationCreate
    } = ASSOCIATION_CNAMUS_MOCK
    const alice = await createAuthTest({ role: "superAdministrator" })
    const input: ApiInputs["association"]["create"] = {
      body: associationCreate,
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    const { id } = await call(apiRouter.association.create, input, { context })

    // Assert - Then
    const output = await getAssociation(alice, id)
    const expected = { ...associationCreate, id, status, commissionRate, hostingFee }
    assert.deepEqual(output, expected)
  })

  it("should create an association that only super administrators manage until it is assigned", async () => {
    // Arrange - Given
    const adecaweb = await createAssociationTest("ADECAWEB")
    const alice = await createAuthTest({ role: "superAdministrator" })
    const bob = await createAuthTest({ role: "superAdministrator" })
    const carol = await createAuthTest({ associationIds: [adecaweb.id] })
    const input: ApiInputs["association"]["create"] = {
      body: ASSOCIATION_CREATE_TEST,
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
      body: ASSOCIATION_CREATE_TEST,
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
      body: { ...ASSOCIATION_CREATE_TEST, name: null as unknown as Association["name"] },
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

  for (const [description, slug] of [
    ["an empty slug", ""],
    ["an uppercase slug", "CNAMUS"],
    ["a slug with a space", "cnam us"],
    ["a slug ending with a dash", "cnamus-"],
    ["a slug longer than the maximum length", "a".repeat(ASSOCIATION_SLUG_MAX_LENGTH + 1)],
  ] as const) {
    it(`should return "BAD_REQUEST" for ${description}, and create nothing`, async () => {
      // Arrange - Given
      const alice = await createAuthTest({ role: "superAdministrator" })
      const input: ApiInputs["association"]["create"] = {
        body: { ...ASSOCIATION_CREATE_TEST, slug },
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
  }

  describe("when another association already uses the values", () => {
    const { siret } = ASSOCIATION_CNAMUS_MOCK

    it('should return "CONFLICT" with the name, and create nothing', async () => {
      // Arrange - Given
      await createAssociationTest("CNAMUS")
      const alice = await createAuthTest({ role: "superAdministrator" })
      const input: ApiInputs["association"]["create"] = {
        body: { ...ASSOCIATION_CREATE_TEST, slug: "cnamus-strasbourg", siret },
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

    it('should return "CONFLICT" with the slug', async () => {
      // Arrange - Given
      await createAssociationTest("CNAMUS")
      const alice = await createAuthTest({ role: "superAdministrator" })
      const input: ApiInputs["association"]["create"] = {
        body: { ...ASSOCIATION_CREATE_TEST, name: "CNAMUS Strasbourg" },
        headers: { authorization: alice.authorization },
      }
      const context = getTestContext(input.headers)

      // Act - When
      const output = call(apiRouter.association.create, input, { context })

      // Assert - Then
      const expected = getConflictError(["slug"])
      await assert.rejects(output, expected)
    })

    it('should return "CONFLICT" with the SIRET', async () => {
      // Arrange - Given
      await createAssociationTest("CNAMUS", { siret })
      const alice = await createAuthTest({ role: "superAdministrator" })
      const input: ApiInputs["association"]["create"] = {
        body: {
          ...ASSOCIATION_CREATE_TEST,
          name: "CNAMUS Strasbourg",
          slug: "cnamus-strasbourg",
          siret,
        },
        headers: { authorization: alice.authorization },
      }
      const context = getTestContext(input.headers)

      // Act - When
      const output = call(apiRouter.association.create, input, { context })

      // Assert - Then
      const expected = getConflictError(["siret"])
      await assert.rejects(output, expected)
    })

    it('should return "CONFLICT" with the name and the SIRET, used by two different associations', async () => {
      // Arrange - Given
      await createAssociationTest("CNAMUS", { siret })
      await createAssociationTest("ADECAWEB")
      const alice = await createAuthTest({ role: "superAdministrator" })
      const input: ApiInputs["association"]["create"] = {
        body: { ...ASSOCIATION_CREATE_TEST, name: "ADECAWEB", slug: "adecaweb-2", siret },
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
          body: { ...ASSOCIATION_CREATE_TEST, siret },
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
      const expected = [getConflictError(["name", "slug", "siret"])]
      assert.deepEqual(output, expected)
      const expectedNames = ["CNAMUS"]
      assert.deepEqual(await getAssociationNames(alice), expectedNames)
    })
  })

  it("should create the groups of the association in Keycloak", async () => {
    // Arrange - Given
    const alice = await createAuthTest({ role: "superAdministrator" })
    const input: ApiInputs["association"]["create"] = {
      body: ASSOCIATION_CREATE_TEST,
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    await call(apiRouter.association.create, input, { context })
    await runQueuedJobsTest()

    // Assert - Then
    const output = [...getKeycloakTest().associationSlugs]
    const expected = [ASSOCIATION_CREATE_TEST.slug]
    assert.deepEqual(output, expected)
  })

  it("should create an association while Keycloak is unreachable", async () => {
    // Arrange - Given
    const alice = await createAuthTest({ role: "superAdministrator" })
    getKeycloakTest().isReachable = false
    const input: ApiInputs["association"]["create"] = {
      body: ASSOCIATION_CREATE_TEST,
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    await call(apiRouter.association.create, input, { context })

    // Assert - Then
    const output = await getAssociationNames(alice)
    const expected = [ASSOCIATION_CREATE_TEST.name]
    assert.deepEqual(output, expected)
  })

  it("should record the creation in the history of the association", async () => {
    // Arrange - Given
    const alice = await createAuthTest({ role: "superAdministrator" })
    const input: ApiInputs["association"]["create"] = {
      body: ASSOCIATION_CREATE_TEST,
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

  it("should publish the creation to the other services once the groups of the association exist", async () => {
    // Arrange - Given
    const gatewayFakeClient = GatewayFakeClient.fake()
    const alice = await createAuthTest({ role: "superAdministrator" })
    const input: ApiInputs["association"]["create"] = {
      body: ASSOCIATION_CREATE_TEST,
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    await call(apiRouter.association.create, input, { context })
    await runQueuedJobsTest()

    // Assert - Then
    const output = gatewayFakeClient
      .getPublishedEvents()
      .map(({ id: _id, occurredAt: _occurredAt, ...event }) => {
        return event
      })
    const expected: typeof output = [
      {
        type: "association.created",
        version: 1,
        source: "admin",
        association: "cnamus",
        data: {
          slug: "cnamus",
          displayName: "CNAMUS",
          status: "ACTIVE",
          commissionRate: ASSOCIATION_SUBSCRIPTION_TEST.commissionRate,
          defaultVatRate: 0,
          overdraftLimitCents: 0,
          membershipFeeCents: 0,
        },
      },
    ]
    assert.deepEqual(output, expected)
    assert.deepEqual([...getKeycloakTest().associationSlugs], ["cnamus"])
  })

  it("should publish nothing while Keycloak refuses to create the groups", async () => {
    // Arrange - Given
    const gatewayFakeClient = GatewayFakeClient.fake()
    getKeycloakTest().isReachable = false
    await createAssociationTest("CNAMUS", { publishedAt: null })
    const job = createJobTest(CreateAssociationGroupsJob, { slug: "cnamus", requestId: null })

    // Act - When
    const execution = job.execute()

    // Assert - Then
    await assert.rejects(execution)
    await runQueuedJobsTest()
    const output = gatewayFakeClient.getPublishedEvents()
    const expected: typeof output = []
    assert.deepEqual(output, expected)
  })

  it("should publish the creation once, even when the creation of the groups runs again", async () => {
    // Arrange - Given
    const gatewayFakeClient = GatewayFakeClient.fake()
    await createAssociationTest("CNAMUS", { publishedAt: null })
    const job = createJobTest(CreateAssociationGroupsJob, { slug: "cnamus", requestId: null })
    await job.execute()

    // Act - When
    await job.execute()
    await runQueuedJobsTest()

    // Assert - Then
    const output = gatewayFakeClient.getPublishedEvents().map((event) => {
      return event.type
    })
    const expected: typeof output = ["association.created"]
    assert.deepEqual(output, expected)
  })

  it("should publish nothing when the creation is refused", async () => {
    // Arrange - Given
    const gatewayFakeClient = GatewayFakeClient.fake()
    await createAssociationTest("CNAMUS")
    const alice = await createAuthTest({ role: "superAdministrator" })
    const input: ApiInputs["association"]["create"] = {
      body: ASSOCIATION_CREATE_TEST,
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    const creation = call(apiRouter.association.create, input, { context })

    // Assert - Then
    await assert.rejects(creation, getConflictError(["name", "slug"]))
    await runQueuedJobsTest()
    const output = gatewayFakeClient.getPublishedEvents()
    const expected: typeof output = []
    assert.deepEqual(output, expected)
  })
})
