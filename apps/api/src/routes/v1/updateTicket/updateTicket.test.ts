import type { TicketV1 } from "@repo/models/TicketV1"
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
  createTicketV1Test,
  getAssociationCaller,
  getGatewayHeaders,
  getServiceCaller,
  requestV1Test,
  sendV1RequestTest,
  TICKET_CREATE_V1_TEST,
} from "../_test/utils.ts"

const PATH = "/v1/associations/cnamus/tickets"
const REQUEST_ID = "b2e4c6a8-1f0d-4c55-8a7e-3c9d2e1f0a77"

const updateTicketTest = async (
  caller: Caller,
  ticketId: TicketV1["ticketId"],
  body: unknown,
): Promise<RequestV1TestOutput> => {
  return await requestV1Test({ method: "PATCH", path: `${PATH}/${ticketId}`, caller, body })
}

const getTicketV1Test = async (ticketId: TicketV1["ticketId"]): Promise<unknown> => {
  const { body } = await requestV1Test({
    method: "GET",
    path: `${PATH}/${ticketId}`,
    caller: CALLER_STUDRP_ADMIN,
  })
  return body
}

describe("updateTicket", () => {
  it("should change the status for the team of STUD'RP, and record who changed it", async () => {
    // Arrange - Given
    await createAssociationTest("CNAMUS")
    const bob = await createAuthTest({ role: "superAdministrator" })
    const ticket = await createTicketV1Test({ association: "cnamus" })

    // Act - When
    const output = await updateTicketTest(
      { ...CALLER_STUDRP_ADMIN, id: bob.userId },
      ticket.ticketId,
      { status: "RESOLVED" },
    )

    // Assert - Then
    const expected = { status: 200, body: { ...ticket, status: "RESOLVED" } }
    assert.deepEqual(output, expected)
    assert.deepEqual(await getTicketV1Test(ticket.ticketId), expected.body)
    const [change] = await getHistoryTest({
      superAdministrator: bob,
      entityTable: "Ticket",
      entityId: ticket.ticketId,
    })
    assert.deepEqual(change, {
      action: "update",
      field: "status",
      oldValue: "open",
      newValue: "resolved",
      modifiedBy: bob.userId,
    })
  })

  it("should publish the change with the request that caused it, and nothing for the status the ticket already has", async () => {
    // Arrange - Given
    const gatewayFakeClient = GatewayFakeClient.fake()
    await createAssociationTest("CNAMUS")
    const { ticketId } = await createTicketV1Test({ association: "cnamus" })

    // Act - When
    for (let attempt = 1; attempt <= 2; attempt += 1) {
      await sendV1RequestTest({
        method: "PATCH",
        path: `${PATH}/${ticketId}`,
        headers: {
          ...getGatewayHeaders(CALLER_STUDRP_ADMIN),
          "content-type": "application/json",
          "x-request-id": REQUEST_ID,
        },
        body: JSON.stringify({ status: "IN_PROGRESS" }),
      })
    }
    await runQueuedJobsTest()

    // Assert - Then
    const output = gatewayFakeClient.getPublishedEvents().map((event) => {
      const { type, association, correlationId, data } = event
      return { type, association, correlationId, data }
    })
    const expected: typeof output = [
      {
        type: "ticket.updated",
        association: "cnamus",
        correlationId: REQUEST_ID,
        data: {
          ticketId,
          status: "IN_PROGRESS",
          lastMessagePreview: TICKET_CREATE_V1_TEST.message,
        },
      },
    ]
    assert.deepEqual(output, expected)
  })

  for (const [description, caller] of [
    ["a board member of the association", getAssociationCaller("cnamus", "BUREAU")],
    ["a board member of another association", getAssociationCaller("adecaweb", "BUREAU")],
    ["a service", getServiceCaller("back")],
  ] as const) {
    it(`should answer 403 to ${description}, and change nothing`, async () => {
      // Arrange - Given
      await createAssociationTest("CNAMUS")
      const ticket = await createTicketV1Test({ association: "cnamus" })

      // Act - When
      const { status: output } = await updateTicketTest(caller, ticket.ticketId, {
        status: "RESOLVED",
      })

      // Assert - Then
      const expected = 403
      assert.strictEqual(output, expected)
      assert.deepEqual(await getTicketV1Test(ticket.ticketId), ticket)
    })
  }

  it("should answer 404 for the ticket of another association, and change nothing", async () => {
    // Arrange - Given
    await createAssociationTest("CNAMUS")
    await createAssociationTest("ADECAWEB")
    const ticket = await createTicketV1Test({ association: "cnamus" })

    // Act - When
    const { status: output } = await requestV1Test({
      method: "PATCH",
      path: `/v1/associations/adecaweb/tickets/${ticket.ticketId}`,
      caller: CALLER_STUDRP_ADMIN,
      body: { status: "RESOLVED" },
    })

    // Assert - Then
    const expected = 404
    assert.strictEqual(output, expected)
    assert.deepEqual(await getTicketV1Test(ticket.ticketId), ticket)
  })

  for (const body of [{}, { status: "resolved" }]) {
    it(`should answer 422 for ${JSON.stringify(body)}`, async () => {
      // Arrange - Given
      await createAssociationTest("CNAMUS")
      const { ticketId } = await createTicketV1Test({ association: "cnamus" })

      // Act - When
      const { status: output } = await updateTicketTest(CALLER_STUDRP_ADMIN, ticketId, body)

      // Assert - Then
      const expected = 422
      assert.strictEqual(output, expected)
    })
  }
})
