import { call, ORPCError } from "@orpc/server"
import { PAGINATION_PER_PAGE_DEFAULT } from "@repo/models/Entity"
import assert from "node:assert/strict"
import { describe, it } from "bun:test"
import type { ApiInputs } from "../../../_test/utils.ts"
import {
  createAssociationTest,
  createAuthTest,
  createAuthWithoutAssociationTest,
  getTestContext,
} from "../../../_test/utils.ts"
import { apiRouter } from "../../router.ts"

describe("user.getFilterValues", () => {
  it('should return "UNAUTHORIZED" when no authorization header is provided', async () => {
    // Arrange - Given
    const input: ApiInputs["user"]["getFilterValues"] = { headers: {}, query: {} }
    const context = getTestContext(input.headers)

    // Act - When
    const output = call(apiRouter.user.getFilterValues, input, { context })

    // Assert - Then
    const expected = new ORPCError("UNAUTHORIZED")
    await assert.rejects(output, expected)
  })

  describe("as a super administrator", () => {
    it("should return every association, sorted by name", async () => {
      // Arrange - Given
      const cnamus = await createAssociationTest("CNAMUS")
      const adecaweb = await createAssociationTest("ADECAWEB")
      const alice = await createAuthTest({ role: "superAdministrator" })
      const input: ApiInputs["user"]["getFilterValues"] = {
        headers: { authorization: alice.authorization },
        query: {},
      }
      const context = getTestContext(input.headers)

      // Act - When
      const output = await call(apiRouter.user.getFilterValues, input, { context })

      // Assert - Then
      const expected = {
        items: [adecaweb, cnamus],
        totalItems: 2,
        perPage: PAGINATION_PER_PAGE_DEFAULT,
      }
      assert.deepEqual(output, expected)
    })

    it("should return only the associations whose name matches the search, ignoring case and accents", async () => {
      // Arrange - Given
      const bda = await createAssociationTest("BDA Kléber")
      await createAssociationTest("CNAMUS")
      const alice = await createAuthTest({ role: "superAdministrator" })
      const input: ApiInputs["user"]["getFilterValues"] = {
        headers: { authorization: alice.authorization },
        query: { query: "kleber" },
      }
      const context = getTestContext(input.headers)

      // Act - When
      const output = await call(apiRouter.user.getFilterValues, input, { context })

      // Assert - Then
      const expected = { items: [bda], totalItems: 1, perPage: PAGINATION_PER_PAGE_DEFAULT }
      assert.deepEqual(output, expected)
    })

    it("should return only the chosen associations, so the selected filter values keep their label", async () => {
      // Arrange - Given
      const cnamus = await createAssociationTest("CNAMUS")
      await createAssociationTest("ADECAWEB")
      const bde = await createAssociationTest("BDE")
      const alice = await createAuthTest({ role: "superAdministrator" })
      const input: ApiInputs["user"]["getFilterValues"] = {
        headers: { authorization: alice.authorization },
        query: { values: [cnamus.id, bde.id] },
      }
      const context = getTestContext(input.headers)

      // Act - When
      const output = await call(apiRouter.user.getFilterValues, input, { context })

      // Assert - Then
      const expected = {
        items: [bde, cnamus],
        totalItems: 2,
        perPage: PAGINATION_PER_PAGE_DEFAULT,
      }
      assert.deepEqual(output, expected)
    })

    it("should return the requested page, with the total count of every page", async () => {
      // Arrange - Given
      await createAssociationTest("Alpha")
      await createAssociationTest("Beta")
      const gamma = await createAssociationTest("Gamma")
      const alice = await createAuthTest({ role: "superAdministrator" })
      const input: ApiInputs["user"]["getFilterValues"] = {
        headers: { authorization: alice.authorization },
        query: { page: 2, perPage: 2 },
      }
      const context = getTestContext(input.headers)

      // Act - When
      const output = await call(apiRouter.user.getFilterValues, input, { context })

      // Assert - Then
      const expected = { items: [gamma], totalItems: 3, perPage: 2 }
      assert.deepEqual(output, expected)
    })
  })

  describe("as an association administrator", () => {
    it("should only return their own associations", async () => {
      // Arrange - Given
      const cnamus = await createAssociationTest("CNAMUS")
      const adecaweb = await createAssociationTest("ADECAWEB")
      const alice = await createAuthTest({ associationIds: [cnamus.id] })
      await createAuthTest({ associationIds: [adecaweb.id] })
      const input: ApiInputs["user"]["getFilterValues"] = {
        headers: { authorization: alice.authorization },
        query: {},
      }
      const context = getTestContext(input.headers)

      // Act - When
      const output = await call(apiRouter.user.getFilterValues, input, { context })

      // Assert - Then
      const expected = { items: [cnamus], totalItems: 1, perPage: PAGINATION_PER_PAGE_DEFAULT }
      assert.deepEqual(output, expected)
    })

    it("should never return an association of another administrator, even when it is chosen", async () => {
      // Arrange - Given
      const cnamus = await createAssociationTest("CNAMUS")
      const adecaweb = await createAssociationTest("ADECAWEB")
      const alice = await createAuthTest({ associationIds: [cnamus.id] })
      await createAuthTest({ associationIds: [adecaweb.id] })
      const input: ApiInputs["user"]["getFilterValues"] = {
        headers: { authorization: alice.authorization },
        query: { values: [cnamus.id, adecaweb.id] },
      }
      const context = getTestContext(input.headers)

      // Act - When
      const output = await call(apiRouter.user.getFilterValues, input, { context })

      // Assert - Then
      const expected = { items: [cnamus], totalItems: 1, perPage: PAGINATION_PER_PAGE_DEFAULT }
      assert.deepEqual(output, expected)
    })

    it("should return no association when they hold none", async () => {
      // Arrange - Given
      await createAssociationTest("CNAMUS")
      const alice = await createAuthWithoutAssociationTest()
      const input: ApiInputs["user"]["getFilterValues"] = {
        headers: { authorization: alice.authorization },
        query: {},
      }
      const context = getTestContext(input.headers)

      // Act - When
      const output = await call(apiRouter.user.getFilterValues, input, { context })

      // Assert - Then
      const expected = { items: [], totalItems: 0, perPage: PAGINATION_PER_PAGE_DEFAULT }
      assert.deepEqual(output, expected)
    })
  })
})
