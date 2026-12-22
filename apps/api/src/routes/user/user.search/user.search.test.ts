import { call, ORPCError } from "@orpc/server"
import type { AuthAuthorization } from "@repo/models/AuthUser"
import { calculateDate } from "@repo/utils/date"
import assert from "node:assert/strict"
import { describe, it } from "bun:test"
import type { ApiInputs } from "../../../_test/utils.ts"
import {
  createAssociationTest,
  createAuthTest,
  createClassicUserTest,
  getTestContext,
  signInClassicTest,
} from "../../../_test/utils.ts"
import { apiRouter } from "../../router.ts"

const USER_AGENT_FIREFOX_LINUX =
  "Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0"
const USER_AGENT_CHROME_WINDOWS =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"

const getDateHoursFromNow = (hours: number): Date => {
  return calculateDate({ date: new Date(), duration: { amount: hours, unit: "hour" } })
}

const useSessionAt = async (authorization: AuthAuthorization, date: Date): Promise<void> => {
  const input: ApiInputs["auth"]["get"] = { headers: { authorization } }
  await call(apiRouter.auth.get, input, { context: getTestContext(input.headers, date) })
}

describe("user.search", () => {
  it('should return "UNAUTHORIZED" when no authorization header is provided', async () => {
    // Arrange - Given
    const input: ApiInputs["user"]["search"] = { headers: {}, query: {} }
    const context = getTestContext(input.headers)

    // Act - When
    const output = call(apiRouter.user.search, input, { context })

    // Assert - Then
    const expected = new ORPCError("UNAUTHORIZED")
    await assert.rejects(output, expected)
  })

  describe("as a super administrator", () => {
    it("should list every user, sorted by display name by default", async () => {
      // Arrange - Given
      const cnamus = await createAssociationTest("CNAMUS")
      const alice = await createAuthTest({ displayName: "Alice", role: "superAdministrator" })
      await createClassicUserTest({
        password: "password-test",
        displayName: "Carol",
        associationIds: [cnamus.id],
      })
      await createClassicUserTest({ password: "password-test", displayName: "Bob" })
      const input: ApiInputs["user"]["search"] = {
        headers: { authorization: alice.authorization },
        query: {},
      }
      const context = getTestContext(input.headers)

      // Act - When
      const { items } = await call(apiRouter.user.search, input, { context })
      const output = items.map((item) => {
        return item.displayName
      })

      // Assert - Then
      const expected = ["Alice", "Bob", "Carol"]
      assert.deepEqual(output, expected)
    })

    it("should only expose the public fields of a user", async () => {
      // Arrange - Given
      const alice = await createAuthTest({ displayName: "Alice", role: "superAdministrator" })
      const input: ApiInputs["user"]["search"] = {
        headers: { authorization: alice.authorization },
        query: {},
      }
      const context = getTestContext(input.headers)

      // Act - When
      const { items } = await call(apiRouter.user.search, input, { context })
      const output = Object.keys(items[0] ?? {}).toSorted()

      // Assert - Then
      const expected = [
        "associations",
        "createdAt",
        "displayName",
        "email",
        "i18nLocale",
        "id",
        "lastConnection",
        "role",
        "timezone",
      ]
      assert.deepEqual(output, expected)
    })

    it("should show the last connection of a user, with their operating system and their browser", async () => {
      // Arrange - Given
      const alice = await createAuthTest({ displayName: "Alice", role: "superAdministrator" })
      const bob = await createAuthTest({ displayName: "Bob", userAgent: USER_AGENT_FIREFOX_LINUX })
      const lastUsed = getDateHoursFromNow(1)
      await useSessionAt(bob.authorization, lastUsed)
      const input: ApiInputs["user"]["search"] = {
        headers: { authorization: alice.authorization },
        query: { query: "Bob" },
      }
      const context = getTestContext(input.headers)

      // Act - When
      const { items } = await call(apiRouter.user.search, input, { context })
      const output = items.map((item) => {
        return item.lastConnection
      })

      // Assert - Then
      const expected = [{ lastUsed, operatingSystemName: "Linux", browserName: "Firefox" }]
      assert.deepEqual(output, expected)
    })

    it("should never expose the rest of what the browser sent", async () => {
      // Arrange - Given
      const alice = await createAuthTest({ displayName: "Alice", role: "superAdministrator" })
      await createAuthTest({ displayName: "Bob", userAgent: USER_AGENT_FIREFOX_LINUX })
      const input: ApiInputs["user"]["search"] = {
        headers: { authorization: alice.authorization },
        query: { query: "Bob" },
      }
      const context = getTestContext(input.headers)

      // Act - When
      const { items } = await call(apiRouter.user.search, input, { context })
      const output = {
        lastConnectionFields: Object.keys(items[0]?.lastConnection ?? {}).toSorted(),
        hasUserAgentDetails: /Mozilla|Gecko|x86_64|133/u.test(JSON.stringify(items)),
      }

      // Assert - Then
      const expected = {
        lastConnectionFields: ["browserName", "lastUsed", "operatingSystemName"],
        hasUserAgentDetails: false,
      }
      assert.deepEqual(output, expected)
    })

    it("should show the latest sign-in of a user who signed in several times", async () => {
      // Arrange - Given
      const alice = await createAuthTest({ displayName: "Alice", role: "superAdministrator" })
      const bob = await createAuthTest({ displayName: "Bob", userAgent: USER_AGENT_FIREFOX_LINUX })
      await signInClassicTest({ ...bob, userAgent: USER_AGENT_CHROME_WINDOWS })
      const input: ApiInputs["user"]["search"] = {
        headers: { authorization: alice.authorization },
        query: { query: "Bob" },
      }
      const context = getTestContext(input.headers)

      // Act - When
      const { items } = await call(apiRouter.user.search, input, { context })
      const output = items.map((item) => {
        return [item.lastConnection?.operatingSystemName, item.lastConnection?.browserName]
      })

      // Assert - Then
      const expected = [["Windows", "Chrome"]]
      assert.deepEqual(output, expected)
    })

    it("should show the session used most recently, even when the user signed in elsewhere since", async () => {
      // Arrange - Given
      const alice = await createAuthTest({ displayName: "Alice", role: "superAdministrator" })
      const bob = await createAuthTest({ displayName: "Bob", userAgent: USER_AGENT_FIREFOX_LINUX })
      await signInClassicTest({ ...bob, userAgent: USER_AGENT_CHROME_WINDOWS })
      const lastUsed = getDateHoursFromNow(1)
      await useSessionAt(bob.authorization, lastUsed)
      const input: ApiInputs["user"]["search"] = {
        headers: { authorization: alice.authorization },
        query: { query: "Bob" },
      }
      const context = getTestContext(input.headers)

      // Act - When
      const { items } = await call(apiRouter.user.search, input, { context })
      const output = items.map((item) => {
        return item.lastConnection
      })

      // Assert - Then
      const expected = [{ lastUsed, operatingSystemName: "Linux", browserName: "Firefox" }]
      assert.deepEqual(output, expected)
    })

    it("should show no last connection for a user who never signed in", async () => {
      // Arrange - Given
      const alice = await createAuthTest({ displayName: "Alice", role: "superAdministrator" })
      await createClassicUserTest({ password: "password-test", displayName: "Bob" })
      const input: ApiInputs["user"]["search"] = {
        headers: { authorization: alice.authorization },
        query: { query: "Bob" },
      }
      const context = getTestContext(input.headers)

      // Act - When
      const { items } = await call(apiRouter.user.search, input, { context })
      const output = items.map((item) => {
        return item.lastConnection
      })

      // Assert - Then
      const expected = [null]
      assert.deepEqual(output, expected)
    })

    it("should show no last connection once the user signed out everywhere", async () => {
      // Arrange - Given
      const alice = await createAuthTest({ displayName: "Alice", role: "superAdministrator" })
      const bob = await createAuthTest({ displayName: "Bob", userAgent: USER_AGENT_FIREFOX_LINUX })
      await call(
        apiRouter.auth.signOut.allSessions,
        { headers: { authorization: bob.authorization } },
        { context: getTestContext({ authorization: bob.authorization }) },
      )
      const input: ApiInputs["user"]["search"] = {
        headers: { authorization: alice.authorization },
        query: { query: "Bob" },
      }
      const context = getTestContext(input.headers)

      // Act - When
      const { items } = await call(apiRouter.user.search, input, { context })
      const output = items.map((item) => {
        return item.lastConnection
      })

      // Assert - Then
      const expected = [null]
      assert.deepEqual(output, expected)
    })

    it("should show a last connection without operating system or browser when the browser did not name itself", async () => {
      // Arrange - Given
      const alice = await createAuthTest({ displayName: "Alice", role: "superAdministrator" })
      await createAuthTest({ displayName: "Bob" })
      const input: ApiInputs["user"]["search"] = {
        headers: { authorization: alice.authorization },
        query: { query: "Bob" },
      }
      const context = getTestContext(input.headers)

      // Act - When
      const { items } = await call(apiRouter.user.search, input, { context })
      const output = items.map((item) => {
        return [item.lastConnection?.operatingSystemName, item.lastConnection?.browserName]
      })

      // Assert - Then
      const expected = [[null, null]]
      assert.deepEqual(output, expected)
    })

    it.each([
      ["asc", ["Alice", "Bob", "Carol", "Dave"]],
      ["desc", ["Carol", "Bob", "Alice", "Dave"]],
    ] as const)(
      "should sort by last connection in the %s direction, the users who never signed in coming last",
      async (sortDirection, expected) => {
        // Arrange - Given
        const alice = await createAuthTest({ displayName: "Alice", role: "superAdministrator" })
        const carol = await createAuthTest({ displayName: "Carol" })
        const bob = await createAuthTest({ displayName: "Bob" })
        await createClassicUserTest({ password: "password-test", displayName: "Dave" })
        await useSessionAt(bob.authorization, getDateHoursFromNow(1))
        await useSessionAt(carol.authorization, getDateHoursFromNow(2))
        const input: ApiInputs["user"]["search"] = {
          headers: { authorization: alice.authorization },
          query: { sortBy: "lastConnection", sortDirection },
        }
        const context = getTestContext(input.headers)

        // Act - When
        const { items } = await call(apiRouter.user.search, input, { context })
        const output = items.map((item) => {
          return item.displayName
        })

        // Assert - Then
        assert.deepEqual(output, expected)
      },
    )

    it("should list the associations of a user by name", async () => {
      // Arrange - Given
      const cnamus = await createAssociationTest("CNAMUS")
      const adecaweb = await createAssociationTest("ADECAWEB")
      const alice = await createAuthTest({ displayName: "Alice", role: "superAdministrator" })
      await createClassicUserTest({
        password: "password-test",
        displayName: "Bob",
        associationIds: [cnamus.id, adecaweb.id],
      })
      const input: ApiInputs["user"]["search"] = {
        headers: { authorization: alice.authorization },
        query: { query: "Bob" },
      }
      const context = getTestContext(input.headers)

      // Act - When
      const { items } = await call(apiRouter.user.search, input, { context })
      const output = items.map((item) => {
        return item.associations
      })

      // Assert - Then
      const expected = [[adecaweb, cnamus]]
      assert.deepEqual(output, expected)
    })

    it("should match the display name whatever the case and the accents", async () => {
      // Arrange - Given
      const alice = await createAuthTest({ displayName: "Alice", role: "superAdministrator" })
      await createClassicUserTest({ password: "password-test", displayName: "Théo LUDWIG" })
      await createClassicUserTest({ password: "password-test", displayName: "Mina TOUAMA" })
      const input: ApiInputs["user"]["search"] = {
        headers: { authorization: alice.authorization },
        query: { query: "theo lud" },
      }
      const context = getTestContext(input.headers)

      // Act - When
      const { items } = await call(apiRouter.user.search, input, { context })
      const output = items.map((item) => {
        return item.displayName
      })

      // Assert - Then
      const expected = ["Théo LUDWIG"]
      assert.deepEqual(output, expected)
    })

    it("should match an accented query against a display name without accents", async () => {
      // Arrange - Given
      const alice = await createAuthTest({ displayName: "Alice", role: "superAdministrator" })
      await createClassicUserTest({ password: "password-test", displayName: "Helene" })
      const input: ApiInputs["user"]["search"] = {
        headers: { authorization: alice.authorization },
        query: { query: "Hélène" },
      }
      const context = getTestContext(input.headers)

      // Act - When
      const { items } = await call(apiRouter.user.search, input, { context })
      const output = items.map((item) => {
        return item.displayName
      })

      // Assert - Then
      const expected = ["Helene"]
      assert.deepEqual(output, expected)
    })

    it("should match the email", async () => {
      // Arrange - Given
      const alice = await createAuthTest({ displayName: "Alice", role: "superAdministrator" })
      await createClassicUserTest({
        password: "password-test",
        displayName: "Bob",
        email: "treasurer@example.com",
      })
      await createClassicUserTest({ password: "password-test", displayName: "Carol" })
      const input: ApiInputs["user"]["search"] = {
        headers: { authorization: alice.authorization },
        query: { query: "TREASURER@" },
      }
      const context = getTestContext(input.headers)

      // Act - When
      const { items } = await call(apiRouter.user.search, input, { context })
      const output = items.map((item) => {
        return item.displayName
      })

      // Assert - Then
      const expected = ["Bob"]
      assert.deepEqual(output, expected)
    })

    for (const specialCharacter of ["%", "_", "\\"]) {
      it(`should find "${specialCharacter}" typed in the query as a literal character`, async () => {
        // Arrange - Given
        const alice = await createAuthTest({ displayName: "Alice", role: "superAdministrator" })
        const displayNameLiteral = `Bob${specialCharacter}Carol`
        await createClassicUserTest({
          password: "password-test",
          displayName: displayNameLiteral,
        })
        await createClassicUserTest({ password: "password-test", displayName: "BobXCarol" })
        const input: ApiInputs["user"]["search"] = {
          headers: { authorization: alice.authorization },
          query: { query: displayNameLiteral },
        }
        const context = getTestContext(input.headers)

        // Act - When
        const { items } = await call(apiRouter.user.search, input, { context })
        const output = items.map((item) => {
          return item.displayName
        })

        // Assert - Then
        const expected = [displayNameLiteral]
        assert.deepEqual(output, expected)
      })
    }

    it("should filter by role", async () => {
      // Arrange - Given
      const alice = await createAuthTest({ displayName: "Alice", role: "superAdministrator" })
      await createClassicUserTest({
        password: "password-test",
        displayName: "Bob",
        role: "associationAdministrator",
      })
      await createClassicUserTest({
        password: "password-test",
        displayName: "Carol",
        role: "associationAdministrator",
      })
      const input: ApiInputs["user"]["search"] = {
        headers: { authorization: alice.authorization },
        query: { role: ["associationAdministrator"] },
      }
      const context = getTestContext(input.headers)

      // Act - When
      const { items } = await call(apiRouter.user.search, input, { context })
      const output = items.map((item) => {
        return item.displayName
      })

      // Assert - Then
      const expected = ["Bob", "Carol"]
      assert.deepEqual(output, expected)
    })

    it("should filter by association, a user matching as soon as they hold one of them", async () => {
      // Arrange - Given
      const cnamus = await createAssociationTest("CNAMUS")
      const adecaweb = await createAssociationTest("ADECAWEB")
      const bde = await createAssociationTest("BDE")
      const alice = await createAuthTest({ displayName: "Alice", role: "superAdministrator" })
      await createClassicUserTest({
        password: "password-test",
        displayName: "Bob",
        associationIds: [cnamus.id, bde.id],
      })
      await createClassicUserTest({
        password: "password-test",
        displayName: "Carol",
        associationIds: [adecaweb.id],
      })
      await createClassicUserTest({
        password: "password-test",
        displayName: "Dave",
        associationIds: [bde.id],
      })
      const input: ApiInputs["user"]["search"] = {
        headers: { authorization: alice.authorization },
        query: { associationIds: [cnamus.id, adecaweb.id] },
      }
      const context = getTestContext(input.headers)

      // Act - When
      const { items } = await call(apiRouter.user.search, input, { context })
      const output = items.map((item) => {
        return item.displayName
      })

      // Assert - Then
      const expected = ["Bob", "Carol"]
      assert.deepEqual(output, expected)
    })

    it("should filter by creation day, read in the timezone of the authenticated user", async () => {
      // Arrange - Given
      const alice = await createAuthTest({ displayName: "Alice", role: "superAdministrator" })
      await call(
        apiRouter.auth.updateTimezone,
        {
          body: { timezone: "America/New_York", timezoneAutoDetected: false },
          headers: { authorization: alice.authorization },
        },
        { context: getTestContext({ authorization: alice.authorization }) },
      )
      await createClassicUserTest({
        password: "password-test",
        displayName: "Day before, last instant",
        createdAt: new Date("2026-03-10T03:59:59.999Z"),
      })
      await createClassicUserTest({
        password: "password-test",
        displayName: "Day, first instant",
        createdAt: new Date("2026-03-10T04:00:00.000Z"),
      })
      await createClassicUserTest({
        password: "password-test",
        displayName: "Day, last instant",
        createdAt: new Date("2026-03-11T03:59:59.999Z"),
      })
      await createClassicUserTest({
        password: "password-test",
        displayName: "Day after, first instant",
        createdAt: new Date("2026-03-11T04:00:00.000Z"),
      })
      const input: ApiInputs["user"]["search"] = {
        headers: { authorization: alice.authorization },
        query: { createdAtFrom: "2026-03-10", createdAtTo: "2026-03-10", sortBy: "createdAt" },
      }
      const context = getTestContext(input.headers)

      // Act - When
      const { items } = await call(apiRouter.user.search, input, { context })
      const output = items.map((item) => {
        return item.displayName
      })

      // Assert - Then
      const expected = ["Day, first instant", "Day, last instant"]
      assert.deepEqual(output, expected)
    })

    it("should leave the other side open when only the first creation day is given", async () => {
      // Arrange - Given
      const alice = await createAuthTest({
        displayName: "Alice",
        role: "superAdministrator",
        createdAt: new Date("2026-01-01T12:00:00.000Z"),
      })
      await createClassicUserTest({
        password: "password-test",
        displayName: "Bob",
        createdAt: new Date("2026-06-01T12:00:00.000Z"),
      })
      await createClassicUserTest({
        password: "password-test",
        displayName: "Carol",
        createdAt: new Date("2026-09-01T12:00:00.000Z"),
      })
      const input: ApiInputs["user"]["search"] = {
        headers: { authorization: alice.authorization },
        query: { createdAtFrom: "2026-06-01" },
      }
      const context = getTestContext(input.headers)

      // Act - When
      const { items } = await call(apiRouter.user.search, input, { context })
      const output = items.map((item) => {
        return item.displayName
      })

      // Assert - Then
      const expected = ["Bob", "Carol"]
      assert.deepEqual(output, expected)
    })

    it("should sort by the asked field in the asked direction", async () => {
      // Arrange - Given
      const alice = await createAuthTest({
        displayName: "Alice",
        role: "superAdministrator",
        createdAt: new Date("2026-02-01T12:00:00.000Z"),
      })
      await createClassicUserTest({
        password: "password-test",
        displayName: "Bob",
        createdAt: new Date("2026-03-01T12:00:00.000Z"),
      })
      await createClassicUserTest({
        password: "password-test",
        displayName: "Carol",
        createdAt: new Date("2026-01-01T12:00:00.000Z"),
      })
      const input: ApiInputs["user"]["search"] = {
        headers: { authorization: alice.authorization },
        query: { sortBy: "createdAt", sortDirection: "desc" },
      }
      const context = getTestContext(input.headers)

      // Act - When
      const { items } = await call(apiRouter.user.search, input, { context })
      const output = items.map((item) => {
        return item.displayName
      })

      // Assert - Then
      const expected = ["Bob", "Alice", "Carol"]
      assert.deepEqual(output, expected)
    })

    it("should sort by the names of the associations, a user without any coming last", async () => {
      // Arrange - Given
      const cnamus = await createAssociationTest("CNAMUS")
      const adecaweb = await createAssociationTest("ADECAWEB")
      const bde = await createAssociationTest("BDE")
      const alice = await createAuthTest({ displayName: "Alice", role: "superAdministrator" })
      await createClassicUserTest({
        password: "password-test",
        displayName: "Bob",
        associationIds: [cnamus.id],
      })
      await createClassicUserTest({
        password: "password-test",
        displayName: "Carol",
        associationIds: [cnamus.id, adecaweb.id],
      })
      await createClassicUserTest({
        password: "password-test",
        displayName: "Dave",
        associationIds: [bde.id],
      })
      const input: ApiInputs["user"]["search"] = {
        headers: { authorization: alice.authorization },
        query: { sortBy: "associations" },
      }
      const context = getTestContext(input.headers)

      // Act - When
      const { items } = await call(apiRouter.user.search, input, { context })
      const output = items.map((item) => {
        return item.displayName
      })

      // Assert - Then
      const expected = ["Carol", "Dave", "Bob", "Alice"]
      assert.deepEqual(output, expected)
    })

    it("should fall back to the default sort when the field is not sortable", async () => {
      // Arrange - Given
      const alice = await createAuthTest({ displayName: "Alice", role: "superAdministrator" })
      await createClassicUserTest({ password: "password-test", displayName: "Carol" })
      await createClassicUserTest({ password: "password-test", displayName: "Bob" })
      const input = {
        headers: { authorization: alice.authorization },
        query: { sortBy: "passwordResetToken", sortDirection: "sideways" },
      } as unknown as ApiInputs["user"]["search"]
      const context = getTestContext(input.headers)

      // Act - When
      const { items } = await call(apiRouter.user.search, input, { context })
      const output = items.map((item) => {
        return item.displayName
      })

      // Assert - Then
      const expected = ["Alice", "Bob", "Carol"]
      assert.deepEqual(output, expected)
    })

    it("should order by the grouped field in the sort direction, then sort inside each group", async () => {
      // Arrange - Given
      const alice = await createAuthTest({
        displayName: "Alice",
        role: "superAdministrator",
        i18nLocale: "fr-FR",
      })
      await createClassicUserTest({
        password: "password-test",
        displayName: "Bob",
        i18nLocale: "en-GB",
      })
      await createClassicUserTest({
        password: "password-test",
        displayName: "Carol",
        i18nLocale: "fr-FR",
      })
      await createClassicUserTest({
        password: "password-test",
        displayName: "Dave",
        i18nLocale: "en-GB",
      })
      const input: ApiInputs["user"]["search"] = {
        headers: { authorization: alice.authorization },
        query: { groupBy: "i18nLocale", sortBy: "displayName", sortDirection: "desc" },
      }
      const context = getTestContext(input.headers)

      // Act - When
      const { items } = await call(apiRouter.user.search, input, { context })
      const output = items.map((item) => {
        return [item.i18nLocale, item.displayName]
      })

      // Assert - Then
      const expected = [
        ["fr-FR", "Carol"],
        ["fr-FR", "Alice"],
        ["en-GB", "Dave"],
        ["en-GB", "Bob"],
      ]
      assert.deepEqual(output, expected)
    })

    it("should return the asked page with the total of users", async () => {
      // Arrange - Given
      const alice = await createAuthTest({ displayName: "Alice", role: "superAdministrator" })
      await createClassicUserTest({ password: "password-test", displayName: "Bob" })
      await createClassicUserTest({ password: "password-test", displayName: "Carol" })
      await createClassicUserTest({ password: "password-test", displayName: "Dave" })
      await createClassicUserTest({ password: "password-test", displayName: "Erin" })
      const input: ApiInputs["user"]["search"] = {
        headers: { authorization: alice.authorization },
        query: { page: 2, perPage: 2 },
      }
      const context = getTestContext(input.headers)

      // Act - When
      const { items, totalItems, perPage } = await call(apiRouter.user.search, input, { context })
      const output = {
        displayNames: items.map((item) => {
          return item.displayName
        }),
        totalItems,
        perPage,
      }

      // Assert - Then
      const expected = { displayNames: ["Carol", "Dave"], totalItems: 5, perPage: 2 }
      assert.deepEqual(output, expected)
    })

    it("should count only the users matching the filters", async () => {
      // Arrange - Given
      const alice = await createAuthTest({ displayName: "Alice", role: "superAdministrator" })
      await createClassicUserTest({ password: "password-test", displayName: "Bob" })
      await createClassicUserTest({ password: "password-test", displayName: "Carol" })
      const input: ApiInputs["user"]["search"] = {
        headers: { authorization: alice.authorization },
        query: { role: ["associationAdministrator"], perPage: 1 },
      }
      const context = getTestContext(input.headers)

      // Act - When
      const { totalItems } = await call(apiRouter.user.search, input, { context })
      const output = totalItems

      // Assert - Then
      const expected = 2
      assert.strictEqual(output, expected)
    })
  })

  describe("as an association administrator", () => {
    it("should list the users of their associations, themselves included", async () => {
      // Arrange - Given
      const cnamus = await createAssociationTest("CNAMUS")
      const adecaweb = await createAssociationTest("ADECAWEB")
      const alice = await createAuthTest({
        displayName: "Alice",
        associationIds: [cnamus.id, adecaweb.id],
      })
      await createClassicUserTest({
        password: "password-test",
        displayName: "Bob",
        associationIds: [cnamus.id],
      })
      await createClassicUserTest({
        password: "password-test",
        displayName: "Carol",
        associationIds: [adecaweb.id],
      })
      const input: ApiInputs["user"]["search"] = {
        headers: { authorization: alice.authorization },
        query: {},
      }
      const context = getTestContext(input.headers)

      // Act - When
      const { items, totalItems } = await call(apiRouter.user.search, input, { context })
      const output = {
        displayNames: items.map((item) => {
          return item.displayName
        }),
        totalItems,
      }

      // Assert - Then
      const expected = { displayNames: ["Alice", "Bob", "Carol"], totalItems: 3 }
      assert.deepEqual(output, expected)
    })

    it("should never list a user of another association", async () => {
      // Arrange - Given
      const cnamus = await createAssociationTest("CNAMUS")
      const adecaweb = await createAssociationTest("ADECAWEB")
      const alice = await createAuthTest({ displayName: "Alice", associationIds: [cnamus.id] })
      await createClassicUserTest({
        password: "password-test",
        displayName: "Bob",
        associationIds: [adecaweb.id],
      })
      await createClassicUserTest({ password: "password-test", displayName: "Carol" })
      const input: ApiInputs["user"]["search"] = {
        headers: { authorization: alice.authorization },
        query: {},
      }
      const context = getTestContext(input.headers)

      // Act - When
      const { items, totalItems } = await call(apiRouter.user.search, input, { context })
      const output = {
        displayNames: items.map((item) => {
          return item.displayName
        }),
        totalItems,
      }

      // Assert - Then
      const expected = { displayNames: ["Alice"], totalItems: 1 }
      assert.deepEqual(output, expected)
    })

    it("should never list a super administrator", async () => {
      // Arrange - Given
      const cnamus = await createAssociationTest("CNAMUS")
      const alice = await createAuthTest({ displayName: "Alice", associationIds: [cnamus.id] })
      await createClassicUserTest({
        password: "password-test",
        displayName: "Bob",
        role: "superAdministrator",
      })
      const input: ApiInputs["user"]["search"] = {
        headers: { authorization: alice.authorization },
        query: { role: ["superAdministrator"] },
      }
      const context = getTestContext(input.headers)

      // Act - When
      const { items, totalItems } = await call(apiRouter.user.search, input, { context })
      const output = { items, totalItems }

      // Assert - Then
      const expected = { items: [], totalItems: 0 }
      assert.deepEqual(output, expected)
    })

    it("should only show the associations they share with a user who holds more", async () => {
      // Arrange - Given
      const cnamus = await createAssociationTest("CNAMUS")
      const adecaweb = await createAssociationTest("ADECAWEB")
      const alice = await createAuthTest({ displayName: "Alice", associationIds: [adecaweb.id] })
      await createClassicUserTest({
        password: "password-test",
        displayName: "Bob",
        associationIds: [cnamus.id, adecaweb.id],
      })
      const input: ApiInputs["user"]["search"] = {
        headers: { authorization: alice.authorization },
        query: { query: "Bob" },
      }
      const context = getTestContext(input.headers)

      // Act - When
      const { items } = await call(apiRouter.user.search, input, { context })
      const output = items.map((item) => {
        return item.associations
      })

      // Assert - Then
      const expected = [[adecaweb]]
      assert.deepEqual(output, expected)
    })

    it("should never find a user through an association they do not manage", async () => {
      // Arrange - Given
      const cnamus = await createAssociationTest("CNAMUS")
      const adecaweb = await createAssociationTest("ADECAWEB")
      const alice = await createAuthTest({ displayName: "Alice", associationIds: [adecaweb.id] })
      await createClassicUserTest({
        password: "password-test",
        displayName: "Bob",
        associationIds: [cnamus.id, adecaweb.id],
      })
      const input: ApiInputs["user"]["search"] = {
        headers: { authorization: alice.authorization },
        query: { associationIds: [cnamus.id] },
      }
      const context = getTestContext(input.headers)

      // Act - When
      const { items, totalItems } = await call(apiRouter.user.search, input, { context })
      const output = { items, totalItems }

      // Assert - Then
      const expected = { items: [], totalItems: 0 }
      assert.deepEqual(output, expected)
    })

    it("should sort by the names of the shared associations only", async () => {
      // Arrange - Given
      const cnamus = await createAssociationTest("CNAMUS")
      const adecaweb = await createAssociationTest("ADECAWEB")
      const bde = await createAssociationTest("BDE")
      const alice = await createAuthTest({
        displayName: "Alice",
        associationIds: [bde.id, cnamus.id],
      })
      await createClassicUserTest({
        password: "password-test",
        displayName: "Bob",
        associationIds: [adecaweb.id, cnamus.id],
      })
      const input: ApiInputs["user"]["search"] = {
        headers: { authorization: alice.authorization },
        query: { sortBy: "associations" },
      }
      const context = getTestContext(input.headers)

      // Act - When
      const { items } = await call(apiRouter.user.search, input, { context })
      const output = items.map((item) => {
        return item.displayName
      })

      // Assert - Then
      const expected = ["Alice", "Bob"]
      assert.deepEqual(output, expected)
    })

    it("should list nobody when they hold no association", async () => {
      // Arrange - Given
      const cnamus = await createAssociationTest("CNAMUS")
      const alice = await createAuthTest({ displayName: "Alice" })
      await createClassicUserTest({
        password: "password-test",
        displayName: "Bob",
        associationIds: [cnamus.id],
      })
      await createClassicUserTest({ password: "password-test", displayName: "Carol" })
      const input: ApiInputs["user"]["search"] = {
        headers: { authorization: alice.authorization },
        query: {},
      }
      const context = getTestContext(input.headers)

      // Act - When
      const { items, totalItems } = await call(apiRouter.user.search, input, { context })
      const output = { items, totalItems }

      // Assert - Then
      const expected = { items: [], totalItems: 0 }
      assert.deepEqual(output, expected)
    })
  })
})
