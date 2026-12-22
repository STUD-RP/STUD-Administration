import { PAGINATION_V1_PAGE_SIZE_DEFAULT } from "@repo/models/AssociationV1"
import type { TicketPageV1 } from "@repo/models/TicketV1"
import assert from "node:assert/strict"
import { describe, it } from "bun:test"
import { createAssociationTest } from "../../../_test/utils.ts"
import type { Caller } from "../getCaller.ts"
import {
  CALLER_STUDRP_ADMIN,
  createTicketV1Test,
  getAssociationCaller,
  getServiceCaller,
  requestV1Test,
} from "../_test/utils.ts"

const PATH = "/v1/associations/cnamus/tickets"
const CALLER_BOARD_MEMBER = getAssociationCaller("cnamus", "BUREAU")

const listSubjectsTest = async (
  caller: Caller,
  query = "",
): Promise<Pick<TicketPageV1, "pagination"> & { subjects: string[] }> => {
  const { body } = await requestV1Test({ method: "GET", path: `${PATH}${query}`, caller })
  const { data, pagination } = body as TicketPageV1
  const subjects = data.map((ticket) => {
    return ticket.subject
  })
  return { subjects, pagination }
}

describe("listTickets", () => {
  it("should list only the tickets of the association, the latest opened first, with their messages", async () => {
    // Arrange - Given
    await createAssociationTest("CNAMUS")
    await createAssociationTest("ADECAWEB")
    const ticketFirst = await createTicketV1Test({ association: "cnamus" })
    const ticketSecond = await createTicketV1Test({ association: "cnamus" })
    await createTicketV1Test({ association: "adecaweb" })
    const callers = [CALLER_BOARD_MEMBER, CALLER_STUDRP_ADMIN]

    // Act - When
    const output = await Promise.all(
      callers.map(async (caller) => {
        return await requestV1Test({ method: "GET", path: PATH, caller })
      }),
    )

    // Assert - Then
    const expected = callers.map(() => {
      return {
        status: 200,
        body: {
          data: [ticketSecond, ticketFirst],
          pagination: {
            page: 1,
            pageSize: PAGINATION_V1_PAGE_SIZE_DEFAULT,
            totalItems: 2,
            totalPages: 1,
          },
        },
      }
    })
    assert.deepEqual(output, expected)
  })

  it("should list the chosen page of the tickets with the chosen status", async () => {
    // Arrange - Given
    await createAssociationTest("CNAMUS")
    for (const subject of ["First", "Second", "Third"]) {
      await createTicketV1Test({ association: "cnamus", ticket: { subject } })
    }
    const { ticketId } = await createTicketV1Test({
      association: "cnamus",
      ticket: { subject: "Resolved" },
    })
    await requestV1Test({
      method: "PATCH",
      path: `${PATH}/${ticketId}`,
      caller: CALLER_STUDRP_ADMIN,
      body: { status: "RESOLVED" },
    })

    // Act - When
    const output = [
      await listSubjectsTest(CALLER_BOARD_MEMBER, "?status=OPEN&page=2&pageSize=2"),
      await listSubjectsTest(CALLER_BOARD_MEMBER, "?status=RESOLVED"),
    ]

    // Assert - Then
    const expected = [
      {
        subjects: ["First"],
        pagination: { page: 2, pageSize: 2, totalItems: 3, totalPages: 2 },
      },
      {
        subjects: ["Resolved"],
        pagination: {
          page: 1,
          pageSize: PAGINATION_V1_PAGE_SIZE_DEFAULT,
          totalItems: 1,
          totalPages: 1,
        },
      },
    ]
    assert.deepEqual(output, expected)
  })

  it("should answer 400 and name the parameter for an unknown status", async () => {
    // Arrange - Given
    await createAssociationTest("CNAMUS")

    // Act - When
    const { status, body } = await requestV1Test({
      method: "GET",
      path: `${PATH}?status=open`,
      caller: CALLER_BOARD_MEMBER,
    })

    // Assert - Then
    const { errors } = body as { errors: Array<{ field: string }> }
    const output = { status, field: errors[0]?.field }
    const expected = { status: 400, field: "status" }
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

      // Act - When
      const { status: output } = await requestV1Test({ method: "GET", path: PATH, caller })

      // Assert - Then
      const expected = 403
      assert.strictEqual(output, expected)
    })
  }
})
