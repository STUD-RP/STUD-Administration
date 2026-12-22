import { call, ORPCError } from "@orpc/server"
import type { Ticket, TicketSearchQuery } from "@repo/models/Ticket"
import assert from "node:assert/strict"
import { describe, it } from "bun:test"
import type { ApiInputs, CreateAuthTestOutput } from "../../../_test/utils.ts"
import {
  createAssociationTest,
  createAuthTest,
  createTicketTest,
  getTestContext,
} from "../../../_test/utils.ts"
import { apiRouter } from "../../router.ts"

const searchSubjectsTest = async (
  user: CreateAuthTestOutput,
  query: Partial<TicketSearchQuery> = {},
): Promise<{ subjects: Array<Ticket["subject"]>; totalItems: number }> => {
  const headers = { authorization: user.authorization }
  const { items, totalItems } = await call(
    apiRouter.ticket.search,
    { headers, query },
    { context: getTestContext(headers) },
  )
  const subjects = items.map((ticket) => {
    return ticket.subject
  })
  return { subjects, totalItems }
}

interface TicketsTest {
  superAdministrator: CreateAuthTestOutput
  alice: CreateAuthTestOutput
  associationIds: Record<"cnamus" | "adecaweb", string>
}

/** The three tickets are opened one day after the other. */
const createTicketsTest = async (): Promise<TicketsTest> => {
  const cnamus = await createAssociationTest("CNAMUS")
  const adecaweb = await createAssociationTest("ADECAWEB")
  const superAdministrator = await createAuthTest({ role: "superAdministrator" })
  const alice = await createAuthTest({ associationIds: [cnamus.id] })
  const paymentTicketId = await createTicketTest({
    user: superAdministrator,
    associationId: cnamus.id,
    subject: "Paiement refusé",
    category: "payment",
    priority: "high",
    now: new Date("2026-11-10T09:00:00.000Z"),
  })
  await createTicketTest({
    user: superAdministrator,
    associationId: adecaweb.id,
    subject: "Connexion impossible",
    category: "access",
    priority: "normal",
    now: new Date("2026-11-11T09:00:00.000Z"),
  })
  await createTicketTest({
    user: superAdministrator,
    associationId: cnamus.id,
    subject: "Écran blanc",
    category: "bug",
    priority: "low",
    now: new Date("2026-11-12T09:00:00.000Z"),
  })
  const headers = { authorization: superAdministrator.authorization }
  await call(
    apiRouter.ticket.updateStatus,
    { headers, params: { id: paymentTicketId }, body: { status: "resolved" } },
    { context: getTestContext(headers) },
  )
  await call(
    apiRouter.ticket.addMessage,
    { headers, params: { id: paymentTicketId }, body: { body: "Corrigé." } },
    { context: getTestContext(headers, new Date("2026-11-13T09:00:00.000Z")) },
  )
  return {
    superAdministrator,
    alice,
    associationIds: { cnamus: cnamus.id, adecaweb: adecaweb.id },
  }
}

describe("ticket.search", () => {
  it('should return "UNAUTHORIZED" when no authorization header is provided', async () => {
    // Arrange - Given
    const input: ApiInputs["ticket"]["search"] = { headers: {}, query: {} }
    const context = getTestContext(input.headers)

    // Act - When
    const output = call(apiRouter.ticket.search, input, { context })

    // Assert - Then
    const expected = new ORPCError("UNAUTHORIZED")
    await assert.rejects(output, expected)
  })

  it("should list the tickets of every association to a super administrator, the latest answered first", async () => {
    // Arrange - Given
    const { superAdministrator } = await createTicketsTest()

    // Act - When
    const output = await searchSubjectsTest(superAdministrator)

    // Assert - Then
    const expected = {
      subjects: ["Paiement refusé", "Écran blanc", "Connexion impossible"],
      totalItems: 3,
    }
    assert.deepEqual(output, expected)
  })

  it("should never list the ticket of another association to an association administrator, even when they filter by it", async () => {
    // Arrange - Given
    const { alice, associationIds } = await createTicketsTest()

    // Act - When
    const output = [
      await searchSubjectsTest(alice),
      await searchSubjectsTest(alice, { associationIds: [associationIds.adecaweb] }),
      await searchSubjectsTest(alice, { query: "Connexion" }),
    ]

    // Assert - Then
    const expected = [
      { subjects: ["Paiement refusé", "Écran blanc"], totalItems: 2 },
      { subjects: [], totalItems: 0 },
      { subjects: [], totalItems: 0 },
    ]
    assert.deepEqual(output, expected)
  })

  for (const [description, query, subjects] of [
    ["status", { status: ["resolved"] }, ["Paiement refusé"]],
    ["category", { category: ["access", "bug"] }, ["Écran blanc", "Connexion impossible"]],
    ["priority", { priority: ["low"] }, ["Écran blanc"]],
    ["subject, whatever the accents and the case", { query: "ecran" }, ["Écran blanc"]],
    ["name of the association", { query: "adeca" }, ["Connexion impossible"]],
  ] satisfies Array<[string, Partial<TicketSearchQuery>, string[]]>) {
    it(`should find the tickets by their ${description}`, async () => {
      // Arrange - Given
      const { superAdministrator } = await createTicketsTest()

      // Act - When
      const output = await searchSubjectsTest(superAdministrator, query)

      // Assert - Then
      const expected = { subjects, totalItems: subjects.length }
      assert.deepEqual(output, expected)
    })
  }

  it("should filter by association", async () => {
    // Arrange - Given
    const { superAdministrator, associationIds } = await createTicketsTest()

    // Act - When
    const output = await searchSubjectsTest(superAdministrator, {
      associationIds: [associationIds.adecaweb],
    })

    // Assert - Then
    const expected = { subjects: ["Connexion impossible"], totalItems: 1 }
    assert.deepEqual(output, expected)
  })

  for (const [sortBy, subjects] of [
    ["priority", ["Écran blanc", "Connexion impossible", "Paiement refusé"]],
    ["createdAt", ["Paiement refusé", "Connexion impossible", "Écran blanc"]],
    ["association", ["Connexion impossible", "Écran blanc", "Paiement refusé"]],
  ] satisfies Array<[TicketSearchQuery["sortBy"], string[]]>) {
    it(`should sort by "${sortBy}"`, async () => {
      // Arrange - Given
      const { superAdministrator } = await createTicketsTest()

      // Act - When
      const { subjects: output } = await searchSubjectsTest(superAdministrator, {
        sortBy,
        sortDirection: "asc",
      })

      // Assert - Then
      const expected = subjects
      assert.deepEqual(output, expected)
    })
  }

  it("should order by the group first, then by the sort within each group", async () => {
    // Arrange - Given
    const { superAdministrator } = await createTicketsTest()

    // Act - When
    const { subjects: output } = await searchSubjectsTest(superAdministrator, {
      groupBy: "association",
      sortBy: "createdAt",
      sortDirection: "asc",
    })

    // Assert - Then
    const expected = ["Connexion impossible", "Paiement refusé", "Écran blanc"]
    assert.deepEqual(output, expected)
  })

  it("should return the requested page, with the total count of every page", async () => {
    // Arrange - Given
    const { superAdministrator } = await createTicketsTest()

    // Act - When
    const output = await searchSubjectsTest(superAdministrator, { page: 2, perPage: 2 })

    // Assert - Then
    const expected = { subjects: ["Connexion impossible"], totalItems: 3 }
    assert.deepEqual(output, expected)
  })
})
