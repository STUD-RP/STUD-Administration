import { call, ORPCError } from "@orpc/server"
import type { Association, AssociationEditable } from "@repo/models/Association"
import { CalendarDayZod } from "@repo/models/Entity"
import type { LogData, LogDataSearchQuery } from "@repo/models/LogData"
import {
  ASSOCIATION_CNAMUS_BANK_SETTINGS_MOCK,
  ASSOCIATION_CNAMUS_MOCK,
} from "@repo/models/mock/Association"
import { calculateDate, getCalendarDayFromDate } from "@repo/utils/date"
import assert from "node:assert/strict"
import { describe, it } from "bun:test"
import type { ApiInputs, CreateAuthTestOutput } from "../../../_test/utils.ts"
import {
  ASSOCIATION_EDITABLE_TEST,
  createAssociationTest,
  createAuthTest,
  createTicketTest,
  getTestContext,
  TICKET_CREATE_TEST,
} from "../../../_test/utils.ts"
import { apiRouter } from "../../router.ts"

interface UpdateAssociationTestInput {
  user: CreateAuthTestOutput
  associationId: Association["id"]
  association: Partial<AssociationEditable> & Pick<AssociationEditable, "name">
}
const updateAssociationTest = async (input: UpdateAssociationTestInput): Promise<void> => {
  const { user, associationId, association } = input
  const headers = { authorization: user.authorization }
  await call(
    apiRouter.association.update,
    {
      params: { id: associationId },
      body: { ...ASSOCIATION_EDITABLE_TEST, ...association },
      headers,
    },
    { context: getTestContext(headers) },
  )
}

interface SearchAssociationHistoryTestInput {
  user: CreateAuthTestOutput
  associationId: Association["id"]
  search?: Partial<LogDataSearchQuery>
}
const searchAssociationHistoryTest = async (
  input: SearchAssociationHistoryTestInput,
): Promise<Array<Pick<LogData, "field" | "newValue">>> => {
  const { user, associationId, search } = input
  const headers = { authorization: user.authorization }
  const { items } = await call(
    apiRouter.logData.search,
    { headers, query: { entityTable: "Association", entityId: associationId, ...search } },
    { context: getTestContext(headers) },
  )
  return items.map(({ field, newValue }) => {
    return { field, newValue }
  })
}

describe("logData.search", () => {
  it('should return "UNAUTHORIZED" when no authorization header is provided', async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const input: ApiInputs["logData"]["search"] = {
      headers: {},
      query: { entityTable: "Association", entityId: cnamus.id },
    }
    const context = getTestContext(input.headers)

    // Act - When
    const output = call(apiRouter.logData.search, input, { context })

    // Assert - Then
    const expected = new ORPCError("UNAUTHORIZED")
    await assert.rejects(output, expected)
  })

  it("should return the history of the association only, the latest change first", async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const adecaweb = await createAssociationTest("ADECAWEB")
    const alice = await createAuthTest({ displayName: "Alice", role: "superAdministrator" })
    await updateAssociationTest({
      user: alice,
      associationId: cnamus.id,
      association: { name: "CNAMUS 2" },
    })
    await updateAssociationTest({
      user: alice,
      associationId: cnamus.id,
      association: { name: "CNAMUS 3" },
    })
    await updateAssociationTest({
      user: alice,
      associationId: adecaweb.id,
      association: { name: "ADECAWEB 2" },
    })
    const input: ApiInputs["logData"]["search"] = {
      headers: { authorization: alice.authorization },
      query: { entityTable: "Association", entityId: cnamus.id },
    }
    const context = getTestContext(input.headers)

    // Act - When
    const output = await call(apiRouter.logData.search, input, { context })

    // Assert - Then
    const change = {
      action: "update",
      field: "name",
      modifiedBy: { id: alice.userId, displayName: "Alice" },
    }
    const expected = [
      { ...change, oldValue: "CNAMUS 2", newValue: "CNAMUS 3" },
      { ...change, oldValue: "CNAMUS", newValue: "CNAMUS 2" },
    ]
    assert.deepEqual(
      output.items.map(({ action, field, modifiedBy, oldValue, newValue }) => {
        return { action, field, modifiedBy, oldValue, newValue }
      }),
      expected,
    )
    assert.strictEqual(output.totalItems, expected.length)
  })

  it("should return the history of an association to an association administrator who manages it", async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const alice = await createAuthTest({ role: "superAdministrator" })
    const bob = await createAuthTest({ associationIds: [cnamus.id] })
    await updateAssociationTest({
      user: alice,
      associationId: cnamus.id,
      association: { name: "CNAMUS 2" },
    })

    // Act - When
    const output = await searchAssociationHistoryTest({ user: bob, associationId: cnamus.id })

    // Assert - Then
    const expected = [{ field: "name", newValue: "CNAMUS 2" }]
    assert.deepEqual(output, expected)
  })

  it("should hide the changes of the bank settings from an association administrator, on the page of the association and in the global history", async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const alice = await createAuthTest({ role: "superAdministrator" })
    const bob = await createAuthTest({ associationIds: [cnamus.id] })
    const { bankAccount, sumupAccount } = ASSOCIATION_CNAMUS_BANK_SETTINGS_MOCK
    const aliceHeaders = { authorization: alice.authorization }
    await call(
      apiRouter.association.updateBankSettings,
      {
        params: { id: cnamus.id },
        body: { bankAccount, sumupAccount: { ...sumupAccount, apiKey: "sup_sk_test" } },
        headers: aliceHeaders,
      },
      { context: getTestContext(aliceHeaders) },
    )
    await updateAssociationTest({
      user: alice,
      associationId: cnamus.id,
      association: { name: "CNAMUS 2" },
    })
    const bobHeaders = { authorization: bob.authorization }

    // Act - When
    const { items, totalItems } = await call(
      apiRouter.logData.search,
      { headers: bobHeaders, query: {} },
      { context: getTestContext(bobHeaders) },
    )
    const output = {
      global: items.map(({ field, newValue }) => {
        return { field, newValue }
      }),
      totalItems,
      association: await searchAssociationHistoryTest({ user: bob, associationId: cnamus.id }),
      bankSettings: await searchAssociationHistoryTest({
        user: bob,
        associationId: cnamus.id,
        search: { field: ["bankAccountIBAN"] },
      }),
    }

    // Assert - Then
    const nameChange = { field: "name", newValue: "CNAMUS 2" }
    const expected = {
      global: [nameChange],
      totalItems: 1,
      association: [nameChange],
      bankSettings: [],
    }
    assert.deepEqual(output, expected)
  })

  it('should return "NOT_FOUND" to an association administrator for an association only assigned to another user', async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const adecaweb = await createAssociationTest("ADECAWEB")
    const alice = await createAuthTest({ associationIds: [cnamus.id] })

    // Act - When
    const output = searchAssociationHistoryTest({ user: alice, associationId: adecaweb.id })

    // Assert - Then
    const expected = new ORPCError("NOT_FOUND", {
      message: `Association "${adecaweb.id}" does not exist.`,
    })
    await assert.rejects(output, expected)
  })

  it('should return "FORBIDDEN" to an association administrator for the history of a user, their own included', async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const alice = await createAuthTest({ associationIds: [cnamus.id] })
    const bob = await createAuthTest({ associationIds: [cnamus.id] })
    const headers = { authorization: alice.authorization }

    // Act - When
    const output = await Promise.allSettled(
      [alice, bob].map(async (user) => {
        return await call(
          apiRouter.logData.search,
          { headers, query: { entityTable: "User", entityId: user.userId } },
          { context: getTestContext(headers) },
        )
      }),
    )

    // Assert - Then
    const refusal = {
      status: "rejected",
      reason: new ORPCError("FORBIDDEN", {
        message: 'Only a "superAdministrator" reads the history of users.',
      }),
    }
    const expected = [refusal, refusal]
    assert.deepEqual(output, expected)
  })

  it("should search the old and the new values, ignoring case and accents", async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("BDA Kléber")
    const alice = await createAuthTest({ role: "superAdministrator" })
    await updateAssociationTest({
      user: alice,
      associationId: cnamus.id,
      association: { name: "BDA", address: ASSOCIATION_CNAMUS_MOCK.address },
    })

    // Act - When
    const output = await Promise.all(
      ["kleber", "PARIS", "null"].map(async (query) => {
        return await searchAssociationHistoryTest({
          user: alice,
          associationId: cnamus.id,
          search: { query },
        })
      }),
    )

    // Assert - Then
    const expected = [
      [{ field: "name", newValue: "BDA" }],
      [{ field: "addressCity", newValue: "Paris" }],
      [],
    ]
    assert.deepEqual(output, expected)
  })

  it("should filter by action, by field, by user and by day", async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const alice = await createAuthTest({ role: "superAdministrator" })
    const bob = await createAuthTest({ role: "superAdministrator" })
    const { siret } = ASSOCIATION_CNAMUS_MOCK
    await updateAssociationTest({
      user: alice,
      associationId: cnamus.id,
      association: { name: "CNAMUS 2" },
    })
    await updateAssociationTest({
      user: bob,
      associationId: cnamus.id,
      association: { name: "CNAMUS 2", siret },
    })
    const tomorrow = CalendarDayZod.parse(
      getCalendarDayFromDate({
        date: calculateDate({ date: new Date(), duration: { amount: 1, unit: "day" } }),
        timezone: "Europe/Paris",
      }),
    )
    const searches: Array<Partial<LogDataSearchQuery>> = [
      { action: ["create"] },
      { field: ["siret"] },
      { modifiedBy: [alice.userId] },
      { modifiedAtFrom: tomorrow },
      { modifiedAtTo: tomorrow },
    ]

    // Act - When
    const output = await Promise.all(
      searches.map(async (search) => {
        return await searchAssociationHistoryTest({
          user: alice,
          associationId: cnamus.id,
          search,
        })
      }),
    )

    // Assert - Then
    const nameChange = { field: "name", newValue: "CNAMUS 2" }
    const siretChange = { field: "siret", newValue: siret }
    const expected = [[], [siretChange], [nameChange], [], [siretChange, nameChange]]
    assert.deepEqual(output, expected)
  })

  it("should return the history of every association and user to a super administrator, naming each", async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const alice = await createAuthTest({ role: "superAdministrator" })
    const bob = await createAuthTest({ displayName: "Bob", role: "superAdministrator" })
    await updateAssociationTest({
      user: alice,
      associationId: cnamus.id,
      association: { name: "CNAMUS 2" },
    })
    const bobHeaders = { authorization: bob.authorization }
    await call(
      apiRouter.auth.updateTheme,
      { body: { theme: "dark" }, headers: bobHeaders },
      { context: getTestContext(bobHeaders) },
    )
    const input: ApiInputs["logData"]["search"] = {
      headers: { authorization: alice.authorization },
      query: {},
    }
    const context = getTestContext(input.headers)

    // Act - When
    const { items } = await call(apiRouter.logData.search, input, { context })

    // Assert - Then
    const output = items.map(({ table, entityId, entityName, field }) => {
      return { table, entityId, entityName, field }
    })
    const expected = [
      { table: "User", entityId: bob.userId, entityName: "Bob", field: "theme" },
      { table: "Association", entityId: cnamus.id, entityName: "CNAMUS 2", field: "name" },
    ]
    assert.deepEqual(output, expected)
  })

  it("should return the history of only the associations they manage to an association administrator", async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const adecaweb = await createAssociationTest("ADECAWEB")
    const alice = await createAuthTest({ role: "superAdministrator" })
    const bob = await createAuthTest({ associationIds: [cnamus.id] })
    for (const association of [cnamus, adecaweb]) {
      await updateAssociationTest({
        user: alice,
        associationId: association.id,
        association: { name: `${association.name} 2` },
      })
    }
    const bobHeaders = { authorization: bob.authorization }
    await call(
      apiRouter.auth.updateTheme,
      { body: { theme: "dark" }, headers: bobHeaders },
      { context: getTestContext(bobHeaders) },
    )

    // Act - When
    const output = await call(
      apiRouter.logData.search,
      { headers: bobHeaders, query: { table: ["Association", "User"] } },
      { context: getTestContext(bobHeaders) },
    )

    // Assert - Then
    const expected = [cnamus.id]
    assert.deepEqual(
      output.items.map(({ entityId }) => {
        return entityId
      }),
      expected,
    )
    assert.strictEqual(output.totalItems, expected.length)
  })

  it("should filter the history of every entity by kind, and search it by the name of the entity", async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const alice = await createAuthTest({ displayName: "Alice", role: "superAdministrator" })
    const headers = { authorization: alice.authorization }
    await updateAssociationTest({
      user: alice,
      associationId: cnamus.id,
      association: { name: "CNAMUS", siret: ASSOCIATION_CNAMUS_MOCK.siret },
    })
    await call(
      apiRouter.auth.updateTheme,
      { body: { theme: "dark" }, headers },
      { context: getTestContext(headers) },
    )
    const searches: Array<Partial<LogDataSearchQuery>> = [
      { table: ["Association"] },
      { table: ["User"] },
      { query: "cnam" },
      { query: "alice" },
    ]

    // Act - When
    const output = await Promise.all(
      searches.map(async (search) => {
        const { items } = await call(
          apiRouter.logData.search,
          { headers, query: search },
          { context: getTestContext(headers) },
        )
        return items.map(({ field }) => {
          return field
        })
      }),
    )

    // Assert - Then
    const expected = [["siret"], ["theme"], ["siret"], ["theme"]]
    assert.deepEqual(output, expected)
  })

  it("should return the history of the tickets of only the associations they manage to an association administrator, naming each", async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const adecaweb = await createAssociationTest("ADECAWEB")
    const alice = await createAuthTest({ associationIds: [cnamus.id] })
    const bob = await createAuthTest({ role: "superAdministrator" })
    const ticketId = await createTicketTest({ user: bob, associationId: cnamus.id })
    await createTicketTest({ user: bob, associationId: adecaweb.id })
    const headers = { authorization: alice.authorization }

    // Act - When
    const responses = await Promise.all(
      [{}, { entityTable: "Ticket" as const, entityId: ticketId }].map(async (query) => {
        return await call(
          apiRouter.logData.search,
          { headers, query },
          { context: getTestContext(headers) },
        )
      }),
    )

    // Assert - Then
    const output = responses.map(({ items }) => {
      return items.map(({ table, entityId, entityName }) => {
        return { table, entityId, entityName }
      })
    })
    const history = [
      { table: "Ticket" as const, entityId: ticketId, entityName: TICKET_CREATE_TEST.subject },
    ]
    const expected = [history, history]
    assert.deepEqual(output, expected)
  })

  it('should return "NOT_FOUND" to an association administrator for the ticket of another association', async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const adecaweb = await createAssociationTest("ADECAWEB")
    const alice = await createAuthTest({ associationIds: [cnamus.id] })
    const bob = await createAuthTest({ associationIds: [adecaweb.id] })
    const ticketId = await createTicketTest({ user: alice, associationId: cnamus.id })
    const headers = { authorization: bob.authorization }

    // Act - When
    const output = call(
      apiRouter.logData.search,
      { headers, query: { entityTable: "Ticket", entityId: ticketId } },
      { context: getTestContext(headers) },
    )

    // Assert - Then
    const expected = new ORPCError("NOT_FOUND", {
      message: `Ticket "${ticketId}" does not exist.`,
    })
    await assert.rejects(output, expected)
  })

  it('should return "BAD_REQUEST" when the entity comes without its kind', async () => {
    // Arrange - Given
    const cnamus = await createAssociationTest("CNAMUS")
    const alice = await createAuthTest({ role: "superAdministrator" })
    const headers = { authorization: alice.authorization }

    // Act - When
    const output = call(
      apiRouter.logData.search,
      { headers, query: { entityId: cnamus.id } },
      { context: getTestContext(headers) },
    )

    // Assert - Then
    const expected = { code: "BAD_REQUEST" }
    await assert.rejects(output, expected)
  })
})
