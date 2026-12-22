import { call } from "@orpc/server"
import { ASSOCIATION_SLUG_MAX_LENGTH } from "@repo/models/Association"
import assert from "node:assert/strict"
import { describe, it } from "bun:test"
import {
  ASSOCIATION_SUBSCRIPTION_TEST,
  createAssociationTest,
  createAuthTest,
  getHistoryTest,
  getKeycloakTest,
  getTestContext,
  runQueuedJobsTest,
} from "../../../_test/utils.ts"
import { GatewayFakeClient } from "../../../tools/gatewayClient/GatewayFakeClient.ts"
import { apiRouter } from "../../router.ts"
import {
  CALLER_STUDRP_ADMIN,
  getAssociationCaller,
  getGatewayHeaders,
  getServiceCaller,
  requestV1Test,
  sendV1RequestTest,
} from "../_test/utils.ts"

const ROUTE = { method: "POST", path: "/v1/associations" } as const

describe("createAssociation", () => {
  for (const [description, caller] of [
    ["a board member", getAssociationCaller("cnamus", "BUREAU")],
    ["a service", getServiceCaller("stud")],
  ] as const) {
    it(`should answer 403 to ${description}, and create nothing`, async () => {
      // Arrange - Given
      const body = { slug: "adecaweb", displayName: "ADECAWEB" }

      // Act - When
      const { status: output } = await requestV1Test({ ...ROUTE, caller, body })

      // Assert - Then
      const expected = 403
      assert.strictEqual(output, expected)
      const association = await requestV1Test({
        method: "GET",
        path: "/v1/associations/adecaweb",
        caller: CALLER_STUDRP_ADMIN,
      })
      assert.strictEqual(association.status, 404)
    })
  }

  it("should create an association with only its slug and its name, under the default terms", async () => {
    // Arrange - Given
    const body = { slug: "cnamus", displayName: "CNAMUS" }

    // Act - When
    const { status, body: bodyCreated } = await requestV1Test({
      ...ROUTE,
      caller: CALLER_STUDRP_ADMIN,
      body,
    })

    // Assert - Then
    const { createdAt: _createdAt, ...association } = bodyCreated as { createdAt: string }
    const output = { status, association }
    const expected = {
      status: 201,
      association: {
        ...body,
        status: "ACTIVE",
        branding: {},
        settings: {
          commissionRate: ASSOCIATION_SUBSCRIPTION_TEST.commissionRate,
          defaultVatRate: 0,
          overdraftLimitCents: 0,
          membershipFeeCents: 0,
          hostingFeeCents: ASSOCIATION_SUBSCRIPTION_TEST.hostingFee.cents,
        },
      },
    }
    assert.deepEqual(output, expected)
  })

  it("should create an association with every setting, and answer where to read it", async () => {
    // Arrange - Given
    const association = {
      slug: "cnamus",
      displayName: "CNAMUS",
      branding: { logoUrl: "https://cdn.studrp.example/cnamus/logo.png", primaryColor: "#0B5FFF" },
      settings: {
        commissionRate: 0.03,
        defaultVatRate: 0.2,
        overdraftLimitCents: 5_00,
        membershipFeeCents: 11_00,
        hostingFeeCents: 50_00,
      },
    }

    // Act - When
    const response = await sendV1RequestTest({
      ...ROUTE,
      headers: {
        ...getGatewayHeaders(CALLER_STUDRP_ADMIN),
        "content-type": "application/json",
      },
      body: JSON.stringify(association),
    })

    // Assert - Then
    const gatewayURL = "https://api.studrp.example/api/admin/v1/associations"
    const location = new URL(response.headers.get("location") ?? "", gatewayURL)
    const { createdAt: _createdAt, ...output } = (await response.json()) as { createdAt: string }
    const expected = { ...association, status: "ACTIVE" }
    assert.deepEqual(output, expected)
    assert.strictEqual(location.href, `${gatewayURL}/cnamus`)
  })

  it("should record the creation in the history, by the user of the administration app who called", async () => {
    // Arrange - Given
    const alice = await createAuthTest({ role: "superAdministrator" })
    const headers = { authorization: alice.authorization }

    // Act - When
    await requestV1Test({
      ...ROUTE,
      caller: { ...CALLER_STUDRP_ADMIN, id: alice.userId },
      body: { slug: "cnamus", displayName: "CNAMUS" },
    })

    // Assert - Then
    const { items } = await call(
      apiRouter.association.search,
      { headers, query: {} },
      { context: getTestContext(headers) },
    )
    const history = await getHistoryTest({
      superAdministrator: alice,
      entityTable: "Association",
      entityId: items[0]?.id ?? "",
    })
    const output = history.map((change) => {
      return change.modifiedBy
    })
    const expected = [alice.userId]
    assert.deepEqual(output, expected)
  })

  it("should record the creation in the history, by nobody known", async () => {
    // Arrange - Given
    const alice = await createAuthTest({ role: "superAdministrator" })
    const headers = { authorization: alice.authorization }

    // Act - When
    await requestV1Test({
      ...ROUTE,
      caller: CALLER_STUDRP_ADMIN,
      body: { slug: "cnamus", displayName: "CNAMUS" },
    })

    // Assert - Then
    const { items } = await call(
      apiRouter.association.search,
      { headers, query: {} },
      { context: getTestContext(headers) },
    )
    const output = await getHistoryTest({
      superAdministrator: alice,
      entityTable: "Association",
      entityId: items[0]?.id ?? "",
    })
    const expected = [
      { action: "create", field: null, oldValue: null, newValue: null, modifiedBy: null },
    ]
    assert.deepEqual(output, expected)
  })

  for (const [field, body] of [
    ["slug", { slug: "cnamus", displayName: "CNAMUS Strasbourg" }],
    ["displayName", { slug: "cnamus-strasbourg", displayName: "CNAMUS" }],
  ] as const) {
    it(`should answer 409 and name "${field}" when another association already uses it`, async () => {
      // Arrange - Given
      await createAssociationTest("CNAMUS")

      // Act - When
      const output = await requestV1Test({ ...ROUTE, caller: CALLER_STUDRP_ADMIN, body })

      // Assert - Then
      const { status, errors } = output.body as {
        status: number
        errors: Array<{ field: string }>
      }
      const expected = { status: 409, fields: [field] }
      assert.deepEqual(
        {
          status,
          fields: errors.map((error) => {
            return error.field
          }),
        },
        expected,
      )
    })
  }

  for (const [field, body] of [
    ["slug", { displayName: "CNAMUS" }],
    ["slug", { slug: "CNAMUS", displayName: "CNAMUS" }],
    ["slug", { slug: "a".repeat(ASSOCIATION_SLUG_MAX_LENGTH + 1), displayName: "CNAMUS" }],
    ["displayName", { slug: "cnamus" }],
    ["branding.primaryColor", { branding: { primaryColor: "blue" } }],
    ["branding.logoUrl", { branding: { logoUrl: "javascript:alert(1)" } }],
    ["branding.logoUrl", { branding: { logoUrl: null } }],
    ["settings.commissionRate", { settings: { commissionRate: 1.5 } }],
    ["settings.membershipFeeCents", { settings: { membershipFeeCents: 11.5 } }],
    ["settings.membershipFeeCents", { settings: { membershipFeeCents: "1100" } }],
    ["settings.membershipFeeCents", { settings: { membershipFeeCents: null } }],
    ["settings.overdraftLimitCents", { settings: { overdraftLimitCents: -1 } }],
    ["displayName", { slug: "cnamus", displayName: "CNAMUS\0" }],
  ] as const) {
    it(`should answer 422 and name "${field}" for ${JSON.stringify(body)}`, async () => {
      // Arrange - Given
      const isIdentityGiven = "slug" in body || "displayName" in body
      const association = isIdentityGiven
        ? body
        : { slug: "cnamus", displayName: "CNAMUS", ...body }

      // Act - When
      const output = await requestV1Test({
        ...ROUTE,
        caller: CALLER_STUDRP_ADMIN,
        body: association,
      })

      // Assert - Then
      const { status, errors } = output.body as {
        status: number
        errors: Array<{ field: string }>
      }
      const expected = { status: 422, field }
      assert.deepEqual({ status, field: errors[0]?.field }, expected)
    })
  }

  it("should create the groups of the association in Keycloak", async () => {
    // Arrange - Given
    const slug = "cnamus"

    // Act - When
    await requestV1Test({
      ...ROUTE,
      caller: CALLER_STUDRP_ADMIN,
      body: { slug, displayName: "CNAMUS" },
    })
    await runQueuedJobsTest()

    // Assert - Then
    const output = [...getKeycloakTest().associationSlugs]
    const expected = [slug]
    assert.deepEqual(output, expected)
  })

  it("should publish the creation to the other services, naming the request that caused it", async () => {
    // Arrange - Given
    const gatewayFakeClient = GatewayFakeClient.fake()
    const requestId = "b2e4c6a8-1f0d-4c55-8a7e-3c9d2e1f0a77"

    // Act - When
    await sendV1RequestTest({
      ...ROUTE,
      headers: {
        ...getGatewayHeaders(CALLER_STUDRP_ADMIN),
        "content-type": "application/json",
        "x-request-id": requestId,
      },
      body: JSON.stringify({ slug: "cnamus", displayName: "CNAMUS" }),
    })
    await runQueuedJobsTest()

    // Assert - Then
    const output = gatewayFakeClient
      .getPublishedEvents()
      .map(({ type, association, correlationId }) => {
        return { type, association, correlationId }
      })
    const expected: typeof output = [
      { type: "association.created", association: "cnamus", correlationId: requestId },
    ]
    assert.deepEqual(output, expected)
  })
})
