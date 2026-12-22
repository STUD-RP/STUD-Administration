import { call, ORPCError } from "@orpc/server"
import type { TicketCreate } from "@repo/models/Ticket"
import {
  TICKET_MESSAGE_BODY_MAX_LENGTH,
  TICKET_SUBJECT_MAX_LENGTH,
  TICKET_SUBJECT_MIN_LENGTH,
} from "@repo/models/Ticket"
import assert from "node:assert/strict"
import { describe, it } from "bun:test"
import type { ApiInputs } from "../../../_test/utils.ts"
import {
  createAssociationTest,
  createAuthTest,
  createTicketTest,
  getHistoryTest,
  getTestContext,
  getTicketTest,
  runQueuedJobsTest,
  TICKET_CREATE_TEST,
  unassignAssociationsDuringTest,
} from "../../../_test/utils.ts"
import { GatewayFakeClient } from "../../../tools/gatewayClient/GatewayFakeClient.ts"
import { apiRouter } from "../../router.ts"

describe("ticket.create", () => {
  it('should return "UNAUTHORIZED" when no authorization header is provided', async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const input: ApiInputs["ticket"]["create"] = {
      body: { ...TICKET_CREATE_TEST, associationId: cnamus.id },
      headers: {},
    }
    const context = getTestContext(input.headers)

    // Act - When
    const output = call(apiRouter.ticket.create, input, { context })

    // Assert - Then
    const expected = new ORPCError("UNAUTHORIZED")
    await assert.rejects(output, expected)
  })

  it("should open a ticket whose first message is its description", async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const alice = await createAuthTest({ displayName: "Alice", associationIds: [cnamus.id] })
    const now = new Date("2026-11-10T09:12:00.000Z")

    // Act - When
    const ticketId = await createTicketTest({ user: alice, associationId: cnamus.id, now })

    // Assert - Then
    const output = await getTicketTest({ user: alice, ticketId })
    const { subject, category, priority, message } = TICKET_CREATE_TEST
    const author = {
      id: alice.userId,
      user: { displayName: "Alice", email: alice.email, role: "associationAdministrator" as const },
    }
    const expected: typeof output = {
      id: ticketId,
      association: cnamus,
      subject,
      category,
      priority,
      status: "open",
      author,
      createdAt: now,
      lastMessageAt: now,
      messages: [{ id: output.messages[0]?.id ?? "", author, body: message, sentAt: now }],
    }
    assert.deepEqual(output, expected)
  })

  it("should open a ticket for any association as a super administrator", async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const alice = await createAuthTest({ role: "superAdministrator" })

    // Act - When
    const ticketId = await createTicketTest({ user: alice, associationId: cnamus.id })

    // Assert - Then
    const { association: output } = await getTicketTest({ user: alice, ticketId })
    const expected = cnamus
    assert.deepEqual(output, expected)
  })

  it("should record who opened the ticket in its history", async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const alice = await createAuthTest({ associationIds: [cnamus.id] })
    const bob = await createAuthTest({ role: "superAdministrator" })

    // Act - When
    const ticketId = await createTicketTest({ user: alice, associationId: cnamus.id })

    // Assert - Then
    const output = await getHistoryTest({
      superAdministrator: bob,
      entityTable: "Ticket",
      entityId: ticketId,
    })
    const expected: typeof output = [
      { action: "create", field: null, oldValue: null, newValue: null, modifiedBy: alice.userId },
    ]
    assert.deepEqual(output, expected)
  })

  it("should publish nothing to the other services", async () => {
    // Arrange - Given
    const gatewayFakeClient = GatewayFakeClient.fake()
    const cnamus = await createAssociationTest("CNAMUS")
    const alice = await createAuthTest({ associationIds: [cnamus.id] })

    // Act - When
    await createTicketTest({ user: alice, associationId: cnamus.id })
    await runQueuedJobsTest()

    // Assert - Then
    const output = gatewayFakeClient.getPublishedEvents()
    const expected: typeof output = []
    assert.deepEqual(output, expected)
  })

  it('should return "NOT_FOUND" for the association of another administrator, and open nothing', async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const adecaweb = await createAssociationTest("ADECAWEB")
    const alice = await createAuthTest({ associationIds: [cnamus.id] })
    const bob = await createAuthTest({ associationIds: [adecaweb.id] })

    // Act - When
    const output = createTicketTest({ user: alice, associationId: adecaweb.id })

    // Assert - Then
    const expected = new ORPCError("NOT_FOUND", {
      message: `Association "${adecaweb.id}" does not exist.`,
    })
    await assert.rejects(output, expected)
    const headers = { authorization: bob.authorization }
    const { totalItems } = await call(
      apiRouter.ticket.search,
      { headers, query: {} },
      { context: getTestContext(headers) },
    )
    assert.strictEqual(totalItems, 0)
  })

  it("should refuse a user who loses the association while they open the ticket", async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const alice = await createAuthTest({ associationIds: [cnamus.id] })

    // Act - When
    const { status: output } = await unassignAssociationsDuringTest({
      userId: alice.userId,
      request: async () => {
        return await createTicketTest({ user: alice, associationId: cnamus.id })
      },
    })

    // Assert - Then
    const expected = "rejected"
    assert.strictEqual(output, expected)
  })

  const ticketsInvalid: Array<[description: string, ticket: Partial<TicketCreate>]> = [
    [
      "a subject shorter than the minimum length once trimmed",
      { subject: ` ${"a".padEnd(TICKET_SUBJECT_MIN_LENGTH - 1, "a")} ` },
    ],
    [
      "a subject longer than the maximum length",
      { subject: "a".repeat(TICKET_SUBJECT_MAX_LENGTH + 1) },
    ],
    ["a blank message", { message: "  \n " }],
    [
      "a message longer than the maximum length",
      { message: "a".repeat(TICKET_MESSAGE_BODY_MAX_LENGTH + 1) },
    ],
  ]
  for (const [description, ticket] of ticketsInvalid) {
    it(`should return "BAD_REQUEST" for ${description}`, async () => {
      // Arrange - Given
      const cnamus = await createAssociationTest("CNAMUS")
      const alice = await createAuthTest({ associationIds: [cnamus.id] })

      // Act - When
      const output = createTicketTest({ user: alice, associationId: cnamus.id, ...ticket })

      // Assert - Then
      const expected = { code: "BAD_REQUEST" }
      await assert.rejects(output, expected)
    })
  }
})
