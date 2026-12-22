import { ASSOCIATION_ADECAWEB_MOCK, ASSOCIATION_CNAMUS_MOCK } from "@repo/models/mock/Association"
import assert from "node:assert/strict"
import { describe, it } from "bun:test"
import {
  createAssociationTest,
  createAuthTest,
  getHistoryTest,
  runQueuedJobsTest,
} from "../../../_test/utils.ts"
import { GatewayFakeClient } from "../../../tools/gatewayClient/GatewayFakeClient.ts"
import type { Caller } from "../getCaller.ts"
import type { RequestV1TestOutput } from "../_test/utils.ts"
import {
  CALLER_STUDRP_ADMIN,
  getAssociationCaller,
  getServiceCaller,
  requestV1Test,
} from "../_test/utils.ts"

const PATH = "/v1/associations/cnamus"

const updateCnamusTest = async (caller: Caller, body: unknown): Promise<RequestV1TestOutput> => {
  return await requestV1Test({ method: "PATCH", path: PATH, caller, body })
}

const getCnamusTest = async (): Promise<RequestV1TestOutput> => {
  return await requestV1Test({ method: "GET", path: PATH, caller: CALLER_STUDRP_ADMIN })
}

describe("updateAssociation", () => {
  it("should update only the fields given by a board member", async () => {
    // Arrange - Given
    await createAssociationTest("CNAMUS", ASSOCIATION_CNAMUS_MOCK)
    const associationBefore = (await getCnamusTest()).body as {
      branding: object
      settings: object
    }
    const caller = getAssociationCaller("cnamus", "STUDENT", "CAISSIER", "BUREAU")

    // Act - When
    const output = await updateCnamusTest(caller, {
      displayName: "CNAMUS Strasbourg",
      branding: { primaryColor: "#E4572E" },
      settings: { defaultVatRate: 0, overdraftLimitCents: 5_00, membershipFeeCents: 0 },
    })

    // Assert - Then
    const expected = {
      status: 200,
      body: {
        ...associationBefore,
        displayName: "CNAMUS Strasbourg",
        branding: { ...associationBefore.branding, primaryColor: "#E4572E" },
        settings: {
          ...associationBefore.settings,
          defaultVatRate: 0,
          overdraftLimitCents: 5_00,
          membershipFeeCents: 0,
        },
      },
    }
    assert.deepEqual(output, expected)
    assert.deepEqual(await getCnamusTest(), expected)
  })

  it("should update the terms of the subscription for the team of STUD'RP", async () => {
    // Arrange - Given
    await createAssociationTest("CNAMUS", ASSOCIATION_CNAMUS_MOCK)

    // Act - When
    const { body } = await updateCnamusTest(CALLER_STUDRP_ADMIN, {
      status: "SUSPENDED",
      settings: { commissionRate: 0, hostingFeeCents: 80_50 },
    })

    // Assert - Then
    const { status, settings } = body as { status: string; settings: Record<string, number> }
    const output = {
      status,
      commissionRate: settings["commissionRate"],
      hostingFeeCents: settings["hostingFeeCents"],
    }
    const expected = { status: "SUSPENDED", commissionRate: 0, hostingFeeCents: 80_50 }
    assert.deepEqual(output, expected)
  })

  for (const body of [
    { status: "ACTIVE" },
    { settings: { commissionRate: 0 } },
    { settings: { hostingFeeCents: 0 } },
    { displayName: "Renamed", settings: { commissionRate: 0 } },
  ]) {
    it(`should answer 403 to a board member who sends ${JSON.stringify(body)}, and update nothing`, async () => {
      // Arrange - Given
      await createAssociationTest("CNAMUS", ASSOCIATION_CNAMUS_MOCK)
      const associationBefore = await getCnamusTest()

      // Act - When
      const { status: output } = await updateCnamusTest(
        getAssociationCaller("cnamus", "BUREAU"),
        body,
      )

      // Assert - Then
      const expected = 403
      assert.strictEqual(output, expected)
      assert.deepEqual(await getCnamusTest(), associationBefore)
    })
  }

  for (const [description, caller] of [
    ["a board member of another association", getAssociationCaller("adecaweb", "BUREAU")],
    ["a student of the association", getAssociationCaller("cnamus", "STUDENT")],
    ["a member with an unknown role", getAssociationCaller("cnamus", "BUREAU_ADJOINT")],
    ["a service", getServiceCaller("back")],
  ] as const) {
    it(`should answer 403 to ${description}, even for an invalid body, and update nothing`, async () => {
      // Arrange - Given
      await createAssociationTest("CNAMUS")
      await createAssociationTest("ADECAWEB")
      const associationBefore = await getCnamusTest()

      // Act - When
      const output = [
        (await updateCnamusTest(caller, { displayName: "Renamed" })).status,
        (await updateCnamusTest(caller, { displayName: "" })).status,
      ]

      // Assert - Then
      const expected = [403, 403]
      assert.deepEqual(output, expected)
      assert.deepEqual(await getCnamusTest(), associationBefore)
    })
  }

  for (const body of [{}, { displayName: "" }, { settings: { membershipFeeCents: -1 } }]) {
    it(`should answer 422 for ${JSON.stringify(body)}`, async () => {
      // Arrange - Given
      await createAssociationTest("CNAMUS")

      // Act - When
      const { status: output } = await updateCnamusTest(CALLER_STUDRP_ADMIN, body)

      // Assert - Then
      const expected = 422
      assert.strictEqual(output, expected)
    })
  }

  it("should answer 409 when another association already uses the name", async () => {
    // Arrange - Given
    await createAssociationTest("CNAMUS")
    await createAssociationTest("ADECAWEB")

    // Act - When
    const { status: output } = await updateCnamusTest(CALLER_STUDRP_ADMIN, {
      displayName: "ADECAWEB",
    })

    // Assert - Then
    const expected = 409
    assert.strictEqual(output, expected)
  })

  it("should answer 404 for an association that does not exist", async () => {
    // Arrange - Given
    const body = { displayName: "CNAMUS" }

    // Act - When
    const { status: output } = await updateCnamusTest(CALLER_STUDRP_ADMIN, body)

    // Assert - Then
    const expected = 404
    assert.strictEqual(output, expected)
  })

  it("should record in the history only the fields that changed, by nobody known", async () => {
    // Arrange - Given
    const { siret, address, overdraftLimit, membershipFee } = ASSOCIATION_CNAMUS_MOCK
    const cnamus = await createAssociationTest("CNAMUS", {
      siret,
      address,
      overdraftLimit,
      membershipFee,
    })
    const alice = await createAuthTest({ role: "superAdministrator" })

    // Act - When
    await updateCnamusTest(CALLER_STUDRP_ADMIN, {
      displayName: "CNAMUS",
      settings: {
        membershipFeeCents: membershipFee.cents,
        overdraftLimitCents: ASSOCIATION_ADECAWEB_MOCK.overdraftLimit.cents,
      },
    })

    // Assert - Then
    const output = await getHistoryTest({
      superAdministrator: alice,
      entityTable: "Association",
      entityId: cnamus.id,
    })
    const expected = [
      {
        action: "update",
        field: "overdraftLimit",
        oldValue: overdraftLimit,
        newValue: ASSOCIATION_ADECAWEB_MOCK.overdraftLimit,
        modifiedBy: null,
      },
    ]
    assert.deepEqual(output, expected)
  })

  it("should publish to the other services the state after each change they know of", async () => {
    // Arrange - Given
    const gatewayFakeClient = GatewayFakeClient.fake()
    await createAssociationTest("CNAMUS", ASSOCIATION_CNAMUS_MOCK)

    // Act - When
    await updateCnamusTest(CALLER_STUDRP_ADMIN, { settings: { hostingFeeCents: 80_50 } })
    await updateCnamusTest(CALLER_STUDRP_ADMIN, { displayName: ASSOCIATION_CNAMUS_MOCK.name })
    await updateCnamusTest(CALLER_STUDRP_ADMIN, { status: "SUSPENDED" })
    await runQueuedJobsTest()

    // Assert - Then
    const output = gatewayFakeClient.getPublishedEvents().map(({ type, data }) => {
      return { type, data }
    })
    const expected: typeof output = [
      {
        type: "association.updated",
        data: {
          slug: "cnamus",
          displayName: ASSOCIATION_CNAMUS_MOCK.name,
          status: "SUSPENDED",
          commissionRate: ASSOCIATION_CNAMUS_MOCK.commissionRate,
          defaultVatRate: ASSOCIATION_CNAMUS_MOCK.defaultVatRate,
          overdraftLimitCents: ASSOCIATION_CNAMUS_MOCK.overdraftLimit.cents,
          membershipFeeCents: ASSOCIATION_CNAMUS_MOCK.membershipFee.cents,
        },
      },
    ]
    assert.deepEqual(output, expected)
  })

  it("should record in the history the board member who updated the association", async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const alice = await createAuthTest({ role: "superAdministrator" })
    const bob = await createAuthTest({ associationIds: [cnamus.id] })
    const caller = { ...getAssociationCaller("cnamus", "BUREAU"), id: bob.userId }

    // Act - When
    await updateCnamusTest(caller, { displayName: "CNAMUS Strasbourg" })

    // Assert - Then
    const history = await getHistoryTest({
      superAdministrator: alice,
      entityTable: "Association",
      entityId: cnamus.id,
    })
    const output = history.map((change) => {
      return change.modifiedBy
    })
    const expected = [bob.userId]
    assert.deepEqual(output, expected)
  })
})
