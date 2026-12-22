import assert from "node:assert/strict"
import { describe, it } from "bun:test"
import { createAssociationTest, createUserTest, getKeycloakTest } from "../../../_test/utils.ts"
import {
  CALLER_STUDRP_ADMIN,
  getAssociationCaller,
  getServiceCaller,
  requestV1Test,
} from "../_test/utils.ts"

const ROUTE = { method: "GET", path: "/v1/associations/cnamus/admin-accounts" } as const

describe("listAdminAccounts", () => {
  for (const [description, caller] of [
    ["a student of the association", getAssociationCaller("cnamus", "STUDENT")],
    ["a board member of another association", getAssociationCaller("adecaweb", "BUREAU")],
    ["a service", getServiceCaller("stud")],
  ] as const) {
    it(`should answer 403 to ${description}`, async () => {
      // Arrange - Given
      await createAssociationTest("CNAMUS")

      // Act - When
      const { status: output } = await requestV1Test({ ...ROUTE, caller })

      // Assert - Then
      const expected = 403
      assert.strictEqual(output, expected)
    })
  }

  for (const [description, caller] of [
    ["a board member of the association", getAssociationCaller("cnamus", "BUREAU")],
    ["the team of STUD'RP", CALLER_STUDRP_ADMIN],
  ] as const) {
    it(`should list only the board of the association to ${description}`, async () => {
      // Arrange - Given
      const cnamus = await createAssociationTest("CNAMUS")
      const adecaweb = await createAssociationTest("ADECAWEB")
      const alice = await createUserTest({ displayName: "Alice", associationIds: [cnamus.id] })
      const bob = await createUserTest({
        displayName: "Bob",
        associationIds: [cnamus.id, adecaweb.id],
      })
      await createUserTest({ displayName: "Carol", associationIds: [adecaweb.id] })
      getKeycloakTest().getAccount(bob.userId).isEnabled = false

      // Act - When
      const output = await requestV1Test({ ...ROUTE, caller })

      // Assert - Then
      const expected = {
        status: 200,
        body: [
          {
            accountId: alice.userId,
            email: alice.email,
            name: "Alice",
            roles: ["BUREAU"],
            active: true,
          },
          {
            accountId: bob.userId,
            email: bob.email,
            name: "Bob",
            roles: ["BUREAU"],
            active: false,
          },
        ],
      }
      assert.deepEqual(output, expected)
    })
  }

  it("should answer 404 for an association that does not exist", async () => {
    // Arrange - Given
    const caller = CALLER_STUDRP_ADMIN

    // Act - When
    const { status: output } = await requestV1Test({ ...ROUTE, caller })

    // Assert - Then
    const expected = 404
    assert.strictEqual(output, expected)
  })
})
