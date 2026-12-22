import assert from "node:assert/strict"
import { describe, it } from "bun:test"
import { createAssociationTest, createAuthTest, createTicketTest } from "../../../_test/utils.ts"
import {
  CALLER_STUDRP_ADMIN,
  createTicketV1Test,
  getAssociationCaller,
  getServiceCaller,
  requestV1Test,
} from "../_test/utils.ts"

describe("getTicket", () => {
  it("should return the ticket to the board of the association and to the team of STUD'RP", async () => {
    // Arrange - Given
    await createAssociationTest("CNAMUS")
    const ticket = await createTicketV1Test({ association: "cnamus" })
    const path = `/v1/associations/cnamus/tickets/${ticket.ticketId}`
    const callers = [getAssociationCaller("cnamus", "BUREAU"), CALLER_STUDRP_ADMIN]

    // Act - When
    const output = await Promise.all(
      callers.map(async (caller) => {
        return await requestV1Test({ method: "GET", path, caller })
      }),
    )

    // Assert - Then
    const expected = callers.map(() => {
      return { status: 200, body: ticket }
    })
    assert.deepEqual(output, expected)
  })

  it("should return a ticket opened from the administration app", async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const alice = await createAuthTest({ associationIds: [cnamus.id] })
    const ticketId = await createTicketTest({ user: alice, associationId: cnamus.id })

    // Act - When
    const { body } = await requestV1Test({
      method: "GET",
      path: `/v1/associations/cnamus/tickets/${ticketId}`,
      caller: CALLER_STUDRP_ADMIN,
    })

    // Assert - Then
    const output = (body as { createdBy: string }).createdBy
    const expected = alice.email
    assert.strictEqual(output, expected)
  })

  it("should answer 404 for the ticket of another association, to its board and to the team of STUD'RP", async () => {
    // Arrange - Given
    await createAssociationTest("CNAMUS")
    await createAssociationTest("ADECAWEB")
    const { ticketId } = await createTicketV1Test({ association: "cnamus" })
    const path = `/v1/associations/adecaweb/tickets/${ticketId}`

    // Act - When
    const responses = await Promise.all(
      [getAssociationCaller("adecaweb", "BUREAU"), CALLER_STUDRP_ADMIN].map(async (caller) => {
        return await requestV1Test({ method: "GET", path, caller })
      }),
    )

    // Assert - Then
    const output = responses.map((response) => {
      return response.status
    })
    const expected = [404, 404]
    assert.deepEqual(output, expected)
  })

  for (const [description, caller] of [
    ["a board member of another association", getAssociationCaller("adecaweb", "BUREAU")],
    ["a student of the association", getAssociationCaller("cnamus", "STUDENT")],
    ["a service", getServiceCaller("back")],
  ] as const) {
    it(`should answer 403 to ${description}`, async () => {
      // Arrange - Given
      await createAssociationTest("CNAMUS")
      const { ticketId } = await createTicketV1Test({ association: "cnamus" })

      // Act - When
      const { status: output } = await requestV1Test({
        method: "GET",
        path: `/v1/associations/cnamus/tickets/${ticketId}`,
        caller,
      })

      // Assert - Then
      const expected = 403
      assert.strictEqual(output, expected)
    })
  }
})
