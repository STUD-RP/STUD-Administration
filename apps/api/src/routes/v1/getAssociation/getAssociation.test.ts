import { ASSOCIATION_CNAMUS_MOCK } from "@repo/models/mock/Association"
import assert from "node:assert/strict"
import { describe, it } from "bun:test"
import { createAssociationTest } from "../../../_test/utils.ts"
import {
  CALLER_STUDRP_ADMIN,
  getAssociationCaller,
  getServiceCaller,
  requestV1Test,
} from "../_test/utils.ts"

describe("getAssociation", () => {
  it("should answer the association in the shape of the contract", async () => {
    // Arrange - Given
    await createAssociationTest("CNAMUS", { ...ASSOCIATION_CNAMUS_MOCK, status: "suspended" })

    // Act - When
    const { status, body } = await requestV1Test({
      method: "GET",
      path: "/v1/associations/cnamus",
      caller: CALLER_STUDRP_ADMIN,
    })

    // Assert - Then
    const { createdAt, ...association } = body as { createdAt: string }
    const output = { status, association }
    const expected = {
      status: 200,
      association: {
        slug: "cnamus",
        displayName: "CNAMUS",
        status: "SUSPENDED",
        branding: {
          logoUrl: ASSOCIATION_CNAMUS_MOCK.logoUrl,
          primaryColor: ASSOCIATION_CNAMUS_MOCK.primaryColor,
        },
        settings: {
          commissionRate: ASSOCIATION_CNAMUS_MOCK.commissionRate,
          defaultVatRate: ASSOCIATION_CNAMUS_MOCK.defaultVatRate,
          overdraftLimitCents: ASSOCIATION_CNAMUS_MOCK.overdraftLimit.cents,
          membershipFeeCents: ASSOCIATION_CNAMUS_MOCK.membershipFee.cents,
          hostingFeeCents: ASSOCIATION_CNAMUS_MOCK.hostingFee.cents,
        },
      },
    }
    assert.deepEqual(output, expected)
    assert.strictEqual(new Date(createdAt).toISOString(), createdAt)
  })

  it("should leave out the branding the association has not chosen", async () => {
    // Arrange - Given
    await createAssociationTest("CNAMUS")

    // Act - When
    const { body } = await requestV1Test({
      method: "GET",
      path: "/v1/associations/cnamus",
      caller: CALLER_STUDRP_ADMIN,
    })

    // Assert - Then
    const output = (body as { branding: unknown }).branding
    const expected = {}
    assert.deepEqual(output, expected)
  })

  for (const [description, caller, expected] of [
    ["a student of the association", getAssociationCaller("cnamus", "STUDENT"), 200],
    ["a member with an unknown role", getAssociationCaller("cnamus", "CAISSIER"), 200],
    ["a service", getServiceCaller("rms"), 200],
    ["a board member of another association", getAssociationCaller("adecaweb", "BUREAU"), 403],
    ["a caller without any role", getAssociationCaller("cnamus"), 403],
  ] as const) {
    it(`should answer ${expected} to ${description}`, async () => {
      // Arrange - Given
      await createAssociationTest("CNAMUS")
      await createAssociationTest("ADECAWEB")

      // Act - When
      const { status: output } = await requestV1Test({
        method: "GET",
        path: "/v1/associations/cnamus",
        caller,
      })

      // Assert - Then
      assert.strictEqual(output, expected)
    })
  }

  for (const [description, slug, expected] of [
    ["an association that does not exist", "unknown", 404],
    ["an invalid slug", "CNAMUS", 400],
  ] as const) {
    it(`should answer ${expected} for ${description}`, async () => {
      // Arrange - Given
      await createAssociationTest("CNAMUS")

      // Act - When
      const { status: output } = await requestV1Test({
        method: "GET",
        path: `/v1/associations/${slug}`,
        caller: getServiceCaller("stud"),
      })

      // Assert - Then
      assert.strictEqual(output, expected)
    })
  }
})
