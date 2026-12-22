import { call, ORPCError } from "@orpc/server"
import type { Ticket, TicketAuthor, TicketMessage } from "@repo/models/Ticket"
import { TICKET_MESSAGE_BODY_MAX_LENGTH } from "@repo/models/Ticket"
import { TICKET_LAST_MESSAGE_PREVIEW_MAX_LENGTH } from "@repo/models/TicketV1"
import assert from "node:assert/strict"
import { describe, it } from "bun:test"
import type { ApiInputs, CreateAuthTestOutput } from "../../../_test/utils.ts"
import {
  createAssociationTest,
  createAuthTest,
  createTicketTest,
  getTestContext,
  getTicketTest,
  runQueuedJobsTest,
  TICKET_CREATE_TEST,
  unassignAssociationsDuringTest,
} from "../../../_test/utils.ts"
import { GatewayFakeClient } from "../../../tools/gatewayClient/GatewayFakeClient.ts"
import { apiRouter } from "../../router.ts"

interface AddMessageTestInput {
  user: CreateAuthTestOutput
  ticketId: Ticket["id"]
  body: string
}
const addMessageTest = async (input: AddMessageTestInput): Promise<void> => {
  const { user, ticketId, body } = input
  const headers = { authorization: user.authorization }
  await call(
    apiRouter.ticket.addMessage,
    { headers, params: { id: ticketId }, body: { body } },
    { context: getTestContext(headers) },
  )
}

const getMessagesTest = async (
  user: CreateAuthTestOutput,
  ticketId: Ticket["id"],
): Promise<Array<{ authorId: TicketAuthor["id"]; body: TicketMessage["body"] }>> => {
  const { messages } = await getTicketTest({ user, ticketId })
  return messages.map(({ author, body }) => {
    return { authorId: author.id, body }
  })
}

describe("ticket.addMessage", () => {
  it('should return "UNAUTHORIZED" when no authorization header is provided', async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const alice = await createAuthTest({ associationIds: [cnamus.id] })
    const ticketId = await createTicketTest({ user: alice, associationId: cnamus.id })
    const input: ApiInputs["ticket"]["addMessage"] = {
      params: { id: ticketId },
      body: { body: "Nous regardons." },
      headers: {},
    }
    const context = getTestContext(input.headers)

    // Act - When
    const output = call(apiRouter.ticket.addMessage, input, { context })

    // Assert - Then
    const expected = new ORPCError("UNAUTHORIZED")
    await assert.rejects(output, expected)
  })

  it("should add the answers of both sides to the thread, the oldest first, and keep the status", async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const alice = await createAuthTest({ associationIds: [cnamus.id] })
    const bob = await createAuthTest({ role: "superAdministrator" })
    const ticketId = await createTicketTest({ user: alice, associationId: cnamus.id })

    // Act - When
    await addMessageTest({ user: bob, ticketId, body: "Nous regardons." })
    await addMessageTest({ user: alice, ticketId, body: "Merci !" })

    // Assert - Then
    const output = await getMessagesTest(alice, ticketId)
    const expected: typeof output = [
      { authorId: alice.userId, body: TICKET_CREATE_TEST.message },
      { authorId: bob.userId, body: "Nous regardons." },
      { authorId: alice.userId, body: "Merci !" },
    ]
    assert.deepEqual(output, expected)
    const { status } = await getTicketTest({ user: alice, ticketId })
    assert.strictEqual(status, "open")
  })

  it("should publish the status and the message to the other services", async () => {
    // Arrange - Given
    const gatewayFakeClient = GatewayFakeClient.fake()
    const cnamus = await createAssociationTest("CNAMUS")
    const alice = await createAuthTest({ associationIds: [cnamus.id] })
    const ticketId = await createTicketTest({ user: alice, associationId: cnamus.id })

    // Act - When
    await addMessageTest({ user: alice, ticketId, body: "Toujours en panne." })
    await runQueuedJobsTest()

    // Assert - Then
    const output = gatewayFakeClient.getPublishedEvents().map(({ type, association, data }) => {
      return { type, association, data }
    })
    const expected: typeof output = [
      {
        type: "ticket.updated",
        association: "cnamus",
        data: { ticketId, status: "OPEN", lastMessagePreview: "Toujours en panne." },
      },
    ]
    assert.deepEqual(output, expected)
  })

  it("should publish nothing while the other services do not know the association", async () => {
    // Arrange - Given
    const gatewayFakeClient = GatewayFakeClient.fake()
    const cnamus = await createAssociationTest("CNAMUS", { publishedAt: null })
    const bob = await createAuthTest({ role: "superAdministrator" })
    const ticketId = await createTicketTest({ user: bob, associationId: cnamus.id })

    // Act - When
    await addMessageTest({ user: bob, ticketId, body: "Bienvenue !" })
    await runQueuedJobsTest()

    // Assert - Then
    const output = gatewayFakeClient.getPublishedEvents()
    const expected: typeof output = []
    assert.deepEqual(output, expected)
    assert.strictEqual((await getMessagesTest(bob, ticketId)).length, 2)
  })

  it("should publish only the start of a long message", async () => {
    // Arrange - Given
    const gatewayFakeClient = GatewayFakeClient.fake()
    const cnamus = await createAssociationTest("CNAMUS")
    const alice = await createAuthTest({ associationIds: [cnamus.id] })
    const ticketId = await createTicketTest({ user: alice, associationId: cnamus.id })
    const body = "mot ".repeat(TICKET_LAST_MESSAGE_PREVIEW_MAX_LENGTH).trim()

    // Act - When
    await addMessageTest({ user: alice, ticketId, body })
    await runQueuedJobsTest()

    // Assert - Then
    const [event] = gatewayFakeClient.getPublishedEvents()
    const preview =
      event?.type === "ticket.updated" ? event.data.lastMessagePreview : "No event is published."
    const output = {
      isShortEnough: preview.length <= TICKET_LAST_MESSAGE_PREVIEW_MAX_LENGTH,
      isStartOfMessage: body.startsWith(preview.replace(/\.\.\.$/u, "")),
    }
    const expected = { isShortEnough: true, isStartOfMessage: true }
    assert.deepEqual(output, expected)
  })

  it('should return "NOT_FOUND" for the ticket of another association, and add and publish nothing', async () => {
    // Arrange - Given
    const gatewayFakeClient = GatewayFakeClient.fake()
    const cnamus = await createAssociationTest("CNAMUS")
    const adecaweb = await createAssociationTest("ADECAWEB")
    const alice = await createAuthTest({ associationIds: [cnamus.id] })
    const bob = await createAuthTest({ associationIds: [adecaweb.id] })
    const ticketId = await createTicketTest({ user: alice, associationId: cnamus.id })

    // Act - When
    const output = addMessageTest({ user: bob, ticketId, body: "Intrusion" })

    // Assert - Then
    const expected = new ORPCError("NOT_FOUND", {
      message: `Ticket "${ticketId}" does not exist.`,
    })
    await assert.rejects(output, expected)
    await runQueuedJobsTest()
    assert.deepEqual(await getMessagesTest(alice, ticketId), [
      { authorId: alice.userId, body: TICKET_CREATE_TEST.message },
    ])
    assert.deepEqual(gatewayFakeClient.getPublishedEvents(), [])
  })

  it("should refuse a user who loses the association while they answer", async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const alice = await createAuthTest({ associationIds: [cnamus.id] })
    const ticketId = await createTicketTest({ user: alice, associationId: cnamus.id })

    // Act - When
    const { status: output } = await unassignAssociationsDuringTest({
      userId: alice.userId,
      request: async () => {
        await addMessageTest({ user: alice, ticketId, body: "Toujours en panne." })
      },
    })

    // Assert - Then
    const expected = "rejected"
    assert.strictEqual(output, expected)
  })

  for (const [description, body] of [
    ["a blank message", "  \n "],
    ["a message longer than the maximum length", "a".repeat(TICKET_MESSAGE_BODY_MAX_LENGTH + 1)],
  ] as const) {
    it(`should return "BAD_REQUEST" for ${description}`, async () => {
      // Arrange - Given
      const cnamus = await createAssociationTest("CNAMUS")
      const alice = await createAuthTest({ associationIds: [cnamus.id] })
      const ticketId = await createTicketTest({ user: alice, associationId: cnamus.id })

      // Act - When
      const output = addMessageTest({ user: alice, ticketId, body })

      // Assert - Then
      const expected = { code: "BAD_REQUEST" }
      await assert.rejects(output, expected)
    })
  }
})
