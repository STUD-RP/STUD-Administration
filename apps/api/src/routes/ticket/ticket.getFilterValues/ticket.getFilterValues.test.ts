import { call, ORPCError } from "@orpc/server"
import { PAGINATION_PER_PAGE_DEFAULT } from "@repo/models/Entity"
import assert from "node:assert/strict"
import { describe, it } from "bun:test"
import type { ApiInputs } from "../../../_test/utils.ts"
import { createAssociationTest, createAuthTest, getTestContext } from "../../../_test/utils.ts"
import { apiRouter } from "../../router.ts"

describe("ticket.getFilterValues", () => {
  it('should return "UNAUTHORIZED" when no authorization header is provided', async () => {
    // Arrange - Given
    const input: ApiInputs["ticket"]["getFilterValues"] = { headers: {}, query: {} }
    const context = getTestContext(input.headers)

    // Act - When
    const output = call(apiRouter.ticket.getFilterValues, input, { context })

    // Assert - Then
    const expected = new ORPCError("UNAUTHORIZED")
    await assert.rejects(output, expected)
  })

  it("should return only the associations the user manages", async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const adecaweb = await createAssociationTest("ADECAWEB")
    const alice = await createAuthTest({ role: "superAdministrator" })
    const bob = await createAuthTest({ associationIds: [cnamus.id] })

    // Act - When
    const output = await Promise.all(
      [alice, bob].map(async ({ authorization }) => {
        const headers = { authorization }
        return await call(
          apiRouter.ticket.getFilterValues,
          { headers, query: {} },
          { context: getTestContext(headers) },
        )
      }),
    )

    // Assert - Then
    const expected = [
      { items: [adecaweb, cnamus], totalItems: 2, perPage: PAGINATION_PER_PAGE_DEFAULT },
      { items: [cnamus], totalItems: 1, perPage: PAGINATION_PER_PAGE_DEFAULT },
    ]
    assert.deepEqual(output, expected)
  })
})
