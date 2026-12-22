import type { TicketMessageV1, TicketV1 } from "@repo/models/TicketV1"
import assert from "node:assert/strict"
import { describe, it } from "bun:test"
import { createAssociationTest, runQueuedJobsTest } from "../../../_test/utils.ts"
import { GatewayFakeClient } from "../../../tools/gatewayClient/GatewayFakeClient.ts"
import {
  CALLER_STUDRP_ADMIN,
  createTicketV1Test,
  getAssociationCaller,
  getServiceCaller,
  requestV1Test,
} from "../_test/utils.ts"

const PATH = "/v1/associations/cnamus/tickets"
const CALLER_BOARD_MEMBER = getAssociationCaller("cnamus", "BUREAU")

const getTicketV1Test = async (ticketId: TicketV1["ticketId"]): Promise<TicketV1> => {
  const { body } = await requestV1Test({
    method: "GET",
    path: `${PATH}/${ticketId}`,
    caller: CALLER_BOARD_MEMBER,
  })
  return body as TicketV1
}

describe("addTicketMessage", () => {
  for (const [description, caller] of [
    ["the team of STUD'RP", CALLER_STUDRP_ADMIN],
    ["a board member of the association", CALLER_BOARD_MEMBER],
  ] as const) {
    it(`should add the answer of ${description} to the thread, keep the status, and publish it`, async () => {
      // Arrange - Given
      const gatewayFakeClient = GatewayFakeClient.fake()
      await createAssociationTest("CNAMUS")
      const ticket = await createTicketV1Test({ association: "cnamus" })

      // Act - When
      const { status, body } = await requestV1Test({
        method: "POST",
        path: `${PATH}/${ticket.ticketId}/messages`,
        caller,
        body: { body: "Nous regardons." },
      })
      await runQueuedJobsTest()

      // Assert - Then
      const message = body as TicketMessageV1
      const output = {
        status,
        message,
        ticket: await getTicketV1Test(ticket.ticketId),
        events: gatewayFakeClient.getPublishedEvents().map(({ type, data }) => {
          return { type, data }
        }),
      }
      const expected: typeof output = {
        status: 201,
        message: { author: caller.id, body: "Nous regardons.", sentAt: message.sentAt },
        ticket: { ...ticket, messages: [...ticket.messages, message] },
        events: [
          {
            type: "ticket.updated",
            data: {
              ticketId: ticket.ticketId,
              status: "OPEN",
              lastMessagePreview: "Nous regardons.",
            },
          },
        ],
      }
      assert.deepEqual(output, expected)
    })
  }

  for (const [description, caller] of [
    ["a board member of another association", getAssociationCaller("adecaweb", "BUREAU")],
    ["a student of the association", getAssociationCaller("cnamus", "STUDENT")],
    ["a service", getServiceCaller("back")],
  ] as const) {
    it(`should answer 403 to ${description}, and add nothing`, async () => {
      // Arrange - Given
      await createAssociationTest("CNAMUS")
      const ticket = await createTicketV1Test({ association: "cnamus" })

      // Act - When
      const { status: output } = await requestV1Test({
        method: "POST",
        path: `${PATH}/${ticket.ticketId}/messages`,
        caller,
        body: { body: "Intrusion" },
      })

      // Assert - Then
      const expected = 403
      assert.strictEqual(output, expected)
      assert.deepEqual(await getTicketV1Test(ticket.ticketId), ticket)
    })
  }

  it("should answer 404 for the ticket of another association, and add nothing", async () => {
    // Arrange - Given
    await createAssociationTest("CNAMUS")
    await createAssociationTest("ADECAWEB")
    const ticket = await createTicketV1Test({ association: "cnamus" })

    // Act - When
    const { status: output } = await requestV1Test({
      method: "POST",
      path: `/v1/associations/adecaweb/tickets/${ticket.ticketId}/messages`,
      caller: getAssociationCaller("adecaweb", "BUREAU"),
      body: { body: "Intrusion" },
    })

    // Assert - Then
    const expected = 404
    assert.strictEqual(output, expected)
    assert.deepEqual(await getTicketV1Test(ticket.ticketId), ticket)
  })

  it("should answer 422 for an empty message", async () => {
    // Arrange - Given
    await createAssociationTest("CNAMUS")
    const { ticketId } = await createTicketV1Test({ association: "cnamus" })

    // Act - When
    const { status: output } = await requestV1Test({
      method: "POST",
      path: `${PATH}/${ticketId}/messages`,
      caller: CALLER_BOARD_MEMBER,
      body: { body: "" },
    })

    // Assert - Then
    const expected = 422
    assert.strictEqual(output, expected)
  })
})
