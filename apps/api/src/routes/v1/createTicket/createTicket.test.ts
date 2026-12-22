import { EntityZod } from "@repo/models/Entity"
import { TICKET_SUBJECT_MIN_LENGTH } from "@repo/models/Ticket"
import type { TicketV1 } from "@repo/models/TicketV1"
import assert from "node:assert/strict"
import { describe, it } from "bun:test"
import {
  createAssociationTest,
  createAuthTest,
  getHistoryTest,
  getTicketTest,
  runQueuedJobsTest,
} from "../../../_test/utils.ts"
import { GatewayFakeClient } from "../../../tools/gatewayClient/GatewayFakeClient.ts"
import {
  CALLER_STUDRP_ADMIN,
  createTicketV1Test,
  getAssociationCaller,
  getServiceCaller,
  requestV1Test,
  TICKET_CREATE_V1_TEST,
} from "../_test/utils.ts"

const ROUTE = { method: "POST", path: "/v1/associations/cnamus/tickets" } as const

describe("createTicket", () => {
  it("should open a ticket for a board member, whose first message is its description", async () => {
    // Arrange - Given
    await createAssociationTest("CNAMUS")
    const caller = getAssociationCaller("cnamus", "STUDENT", "BUREAU")

    // Act - When
    const { status, body } = await requestV1Test({ ...ROUTE, caller, body: TICKET_CREATE_V1_TEST })

    // Assert - Then
    const { ticketId, createdAt, messages } = body as TicketV1
    const output = { status, body, isTicketIdValid: EntityZod.id.safeParse(ticketId).success }
    const { message, ...ticket } = TICKET_CREATE_V1_TEST
    const expected = {
      status: 201,
      body: {
        ...ticket,
        ticketId,
        status: "OPEN",
        createdBy: caller.id,
        createdAt,
        messages: [{ author: caller.id, body: message, sentAt: createdAt }],
      },
      isTicketIdValid: true,
    }
    assert.deepEqual(output, expected)
    assert.strictEqual(messages.length, 1)
  })

  it("should name by their email a board member who is a user, and record them in the history", async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const alice = await createAuthTest({ associationIds: [cnamus.id] })
    const bob = await createAuthTest({ role: "superAdministrator" })
    const caller = { ...getAssociationCaller("cnamus", "BUREAU"), id: alice.userId }

    // Act - When
    const { ticketId, createdBy } = await createTicketV1Test({ association: "cnamus", caller })

    // Assert - Then
    const { author } = await getTicketTest({ user: alice, ticketId })
    const history = await getHistoryTest({
      superAdministrator: bob,
      entityTable: "Ticket",
      entityId: ticketId,
    })
    const output = { createdBy, authorId: author.id, modifiedBy: history[0]?.modifiedBy }
    const expected = {
      createdBy: alice.email,
      authorId: alice.userId,
      modifiedBy: alice.userId,
    }
    assert.deepEqual(output, expected)
  })

  it("should record in the history, without a name, a ticket opened by a person who is not a user", async () => {
    // Arrange - Given
    await createAssociationTest("CNAMUS")
    const bob = await createAuthTest({ role: "superAdministrator" })

    // Act - When
    const { ticketId } = await createTicketV1Test({ association: "cnamus" })

    // Assert - Then
    const output = await getHistoryTest({
      superAdministrator: bob,
      entityTable: "Ticket",
      entityId: ticketId,
    })
    const expected: typeof output = [
      { action: "create", field: null, oldValue: null, newValue: null, modifiedBy: null },
    ]
    assert.deepEqual(output, expected)
  })

  it("should give a normal priority to a ticket that leaves it out", async () => {
    // Arrange - Given
    await createAssociationTest("CNAMUS")

    // Act - When
    const { priority: output } = await createTicketV1Test({
      association: "cnamus",
      ticket: { priority: undefined },
    })

    // Assert - Then
    const expected = "NORMAL"
    assert.strictEqual(output, expected)
  })

  it("should publish nothing to the other services", async () => {
    // Arrange - Given
    const gatewayFakeClient = GatewayFakeClient.fake()
    await createAssociationTest("CNAMUS")

    // Act - When
    await createTicketV1Test({ association: "cnamus" })
    await runQueuedJobsTest()

    // Assert - Then
    const output = gatewayFakeClient.getPublishedEvents()
    const expected: typeof output = []
    assert.deepEqual(output, expected)
  })

  for (const [description, caller] of [
    ["a board member of another association", getAssociationCaller("adecaweb", "BUREAU")],
    ["a student of the association", getAssociationCaller("cnamus", "STUDENT")],
    ["the team of STUD'RP", CALLER_STUDRP_ADMIN],
    ["a service", getServiceCaller("back")],
  ] as const) {
    it(`should answer 403 to ${description}`, async () => {
      // Arrange - Given
      await createAssociationTest("CNAMUS")

      // Act - When
      const { status: output } = await requestV1Test({
        ...ROUTE,
        caller,
        body: TICKET_CREATE_V1_TEST,
      })

      // Assert - Then
      const expected = 403
      assert.strictEqual(output, expected)
    })
  }

  it("should answer 404 for an association that does not exist", async () => {
    // Arrange - Given
    const caller = getAssociationCaller("cnamus", "BUREAU")

    // Act - When
    const { status: output } = await requestV1Test({
      ...ROUTE,
      caller,
      body: TICKET_CREATE_V1_TEST,
    })

    // Assert - Then
    const expected = 404
    assert.strictEqual(output, expected)
  })

  for (const [field, value] of [
    ["subject", "a".padEnd(TICKET_SUBJECT_MIN_LENGTH - 1, "a")],
    ["category", "payment"],
    ["priority", "URGENT"],
    ["message", ""],
  ] as const) {
    it(`should answer 422 and name the field when "${field}" is "${value}"`, async () => {
      // Arrange - Given
      await createAssociationTest("CNAMUS")

      // Act - When
      const { status, body } = await requestV1Test({
        ...ROUTE,
        caller: getAssociationCaller("cnamus", "BUREAU"),
        body: { ...TICKET_CREATE_V1_TEST, [field]: value },
      })

      // Assert - Then
      const { errors } = body as { errors: Array<{ field: string }> }
      const output = { status, field: errors[0]?.field }
      const expected = { status: 422, field }
      assert.deepEqual(output, expected)
    })
  }
})
