import { call, ORPCError } from "@orpc/server"
import type { Ticket, TicketStatus } from "@repo/models/Ticket"
import assert from "node:assert/strict"
import { describe, it } from "bun:test"
import type { ApiInputs, CreateAuthTestOutput } from "../../../_test/utils.ts"
import {
  createAssociationTest,
  createAuthTest,
  createTicketTest,
  getHistoryTest,
  getTestContext,
  getTicketTest,
  runQueuedJobsTest,
  TICKET_CREATE_TEST,
} from "../../../_test/utils.ts"
import { GatewayFakeClient } from "../../../tools/gatewayClient/GatewayFakeClient.ts"
import { apiRouter } from "../../router.ts"

interface UpdateStatusTestInput {
  user: CreateAuthTestOutput
  ticketId: Ticket["id"]
  status: TicketStatus
}
const updateStatusTest = async (input: UpdateStatusTestInput): Promise<void> => {
  const { user, ticketId, status } = input
  const headers = { authorization: user.authorization }
  await call(
    apiRouter.ticket.updateStatus,
    { headers, params: { id: ticketId }, body: { status } },
    { context: getTestContext(headers) },
  )
}

describe("ticket.updateStatus", () => {
  it('should return "UNAUTHORIZED" when no authorization header is provided', async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const alice = await createAuthTest({ associationIds: [cnamus.id] })
    const ticketId = await createTicketTest({ user: alice, associationId: cnamus.id })
    const input: ApiInputs["ticket"]["updateStatus"] = {
      params: { id: ticketId },
      body: { status: "resolved" },
      headers: {},
    }
    const context = getTestContext(input.headers)

    // Act - When
    const output = call(apiRouter.ticket.updateStatus, input, { context })

    // Assert - Then
    const expected = new ORPCError("UNAUTHORIZED")
    await assert.rejects(output, expected)
  })

  it("should change the status, record who changed it, and publish it with the last message", async () => {
    // Arrange - Given
    const gatewayFakeClient = GatewayFakeClient.fake()
    const cnamus = await createAssociationTest("CNAMUS")
    const alice = await createAuthTest({ associationIds: [cnamus.id] })
    const bob = await createAuthTest({ role: "superAdministrator" })
    const ticketId = await createTicketTest({ user: alice, associationId: cnamus.id })

    // Act - When
    await updateStatusTest({ user: bob, ticketId, status: "waitingCustomer" })
    await runQueuedJobsTest()

    // Assert - Then
    const { status } = await getTicketTest({ user: alice, ticketId })
    const [change] = await getHistoryTest({
      superAdministrator: bob,
      entityTable: "Ticket",
      entityId: ticketId,
    })
    const events = gatewayFakeClient.getPublishedEvents().map(({ type, association, data }) => {
      return { type, association, data }
    })
    const output = { status, change, events }
    const expected: typeof output = {
      status: "waitingCustomer",
      change: {
        action: "update",
        field: "status",
        oldValue: "open",
        newValue: "waitingCustomer",
        modifiedBy: bob.userId,
      },
      events: [
        {
          type: "ticket.updated",
          association: "cnamus",
          data: {
            ticketId,
            status: "WAITING_CUSTOMER",
            lastMessagePreview: TICKET_CREATE_TEST.message,
          },
        },
      ],
    }
    assert.deepEqual(output, expected)
  })

  it("should record and publish nothing for the status the ticket already has", async () => {
    // Arrange - Given
    const gatewayFakeClient = GatewayFakeClient.fake()
    const cnamus = await createAssociationTest("CNAMUS")
    const bob = await createAuthTest({ role: "superAdministrator" })
    const ticketId = await createTicketTest({ user: bob, associationId: cnamus.id })

    // Act - When
    await updateStatusTest({ user: bob, ticketId, status: "open" })
    await runQueuedJobsTest()

    // Assert - Then
    const history = await getHistoryTest({
      superAdministrator: bob,
      entityTable: "Ticket",
      entityId: ticketId,
    })
    const output = {
      historyFields: history.map((change) => {
        return change.field
      }),
      events: gatewayFakeClient.getPublishedEvents(),
    }
    const expected: typeof output = { historyFields: [null], events: [] }
    assert.deepEqual(output, expected)
  })

  it('should return "FORBIDDEN" to an association administrator for their own ticket, and change nothing', async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const alice = await createAuthTest({ associationIds: [cnamus.id] })
    const ticketId = await createTicketTest({ user: alice, associationId: cnamus.id })

    // Act - When
    const output = updateStatusTest({ user: alice, ticketId, status: "resolved" })

    // Assert - Then
    const expected = new ORPCError("FORBIDDEN", {
      message: 'Only a "superAdministrator" changes the status of tickets.',
    })
    await assert.rejects(output, expected)
    const { status } = await getTicketTest({ user: alice, ticketId })
    assert.strictEqual(status, "open")
  })

  it('should return "NOT_FOUND" for a ticket that does not exist', async () => {
    // Arrange - Given
    const bob = await createAuthTest({ role: "superAdministrator" })
    const ticketId = "01a1c53d-3a11-7c1e-9d4b-6f0e5b7a1c99"

    // Act - When
    const output = updateStatusTest({ user: bob, ticketId, status: "resolved" })

    // Assert - Then
    const expected = new ORPCError("NOT_FOUND", {
      message: `Ticket "${ticketId}" does not exist.`,
    })
    await assert.rejects(output, expected)
  })
})
