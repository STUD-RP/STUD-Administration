import { call, ORPCError } from "@orpc/server"
import assert from "node:assert/strict"
import { describe, it } from "bun:test"
import type { ApiInputs } from "../../../_test/utils.ts"
import {
  createAssociationTest,
  createAuthTest,
  createTicketTest,
  getTestContext,
  getTicketTest,
} from "../../../_test/utils.ts"
import { apiRouter } from "../../router.ts"

const TICKET_ID_UNKNOWN = "01a1c53d-3a11-7c1e-9d4b-6f0e5b7a1c99"

describe("ticket.get", () => {
  it('should return "UNAUTHORIZED" when no authorization header is provided', async () => {
    // Arrange - Given
    const input: ApiInputs["ticket"]["get"] = { params: { id: TICKET_ID_UNKNOWN }, headers: {} }
    const context = getTestContext(input.headers)

    // Act - When
    const output = call(apiRouter.ticket.get, input, { context })

    // Assert - Then
    const expected = new ORPCError("UNAUTHORIZED")
    await assert.rejects(output, expected)
  })

  it("should return the ticket of their association to another administrator of it", async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const alice = await createAuthTest({ associationIds: [cnamus.id] })
    const bob = await createAuthTest({ associationIds: [cnamus.id] })
    const ticketId = await createTicketTest({ user: alice, associationId: cnamus.id })

    // Act - When
    const ticket = await getTicketTest({ user: bob, ticketId })

    // Assert - Then
    const output = ticket.author.id
    const expected = alice.userId
    assert.strictEqual(output, expected)
  })

  it('should return "NOT_FOUND" for the ticket of another association, like for a ticket that does not exist', async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const adecaweb = await createAssociationTest("ADECAWEB")
    const alice = await createAuthTest({ associationIds: [cnamus.id] })
    const bob = await createAuthTest({ associationIds: [adecaweb.id] })
    const ticketIds = [
      await createTicketTest({ user: alice, associationId: cnamus.id }),
      TICKET_ID_UNKNOWN,
    ]

    for (const ticketId of ticketIds) {
      // Act - When
      const output = getTicketTest({ user: bob, ticketId })

      // Assert - Then
      const expected = new ORPCError("NOT_FOUND", {
        message: `Ticket "${ticketId}" does not exist.`,
      })
      await assert.rejects(output, expected)
    }
  })
})
