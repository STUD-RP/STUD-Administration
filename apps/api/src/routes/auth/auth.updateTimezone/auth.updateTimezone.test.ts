import { call, ORPCError } from "@orpc/server"
import assert from "node:assert/strict"
import { describe, it } from "bun:test"
import type { ApiInputs } from "../../../_test/utils.ts"
import { createAuthTest, getHistoryTest, getTestContext } from "../../../_test/utils.ts"
import { apiRouter } from "../../router.ts"

describe("auth.updateTimezone", () => {
  it('should return "UNAUTHORIZED" when no authorization header is provided', async () => {
    // Arrange - Given
    const input: ApiInputs["auth"]["updateTimezone"] = {
      body: { timezone: "America/Los_Angeles", timezoneAutoDetected: false },
      headers: {},
    }
    const context = getTestContext(input.headers)

    // Act - When
    const output = call(apiRouter.auth.updateTimezone, input, { context })

    // Assert - Then
    const expected = new ORPCError("UNAUTHORIZED")
    await assert.rejects(output, expected)
  })

  it("should persist the timezone chosen manually by the authenticated user", async () => {
    // Arrange - Given
    const alice = await createAuthTest()
    const input: ApiInputs["auth"]["updateTimezone"] = {
      body: { timezone: "America/Los_Angeles", timezoneAutoDetected: false },
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    await call(apiRouter.auth.updateTimezone, input, { context })

    // Assert - Then
    const output = await call(
      apiRouter.auth.get,
      { headers: { authorization: alice.authorization } },
      { context },
    )
    const expected = { timezone: "America/Los_Angeles", timezoneAutoDetected: false }
    assert.deepEqual(
      { timezone: output.user.timezone, timezoneAutoDetected: output.user.timezoneAutoDetected },
      expected,
    )
  })

  it("should store, and return, the listed name of a timezone sent under a legacy name", async () => {
    // Arrange - Given
    const alice = await createAuthTest()
    const input: ApiInputs["auth"]["updateTimezone"] = {
      body: { timezone: "America/Indianapolis", timezoneAutoDetected: true },
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    const updateOutput = await call(apiRouter.auth.updateTimezone, input, { context })
    const getOutput = await call(
      apiRouter.auth.get,
      { headers: { authorization: alice.authorization } },
      { context },
    )

    // Assert - Then
    const output = { returned: updateOutput.timezone, stored: getOutput.user.timezone }
    const expected = {
      returned: "America/Indiana/Indianapolis",
      stored: "America/Indiana/Indianapolis",
    }
    assert.deepEqual(output, expected)
  })

  it("should record the new timezone in the history of the authenticated user", async () => {
    // Arrange - Given
    const alice = await createAuthTest({ role: "superAdministrator", timezone: "Europe/Paris" })
    const input: ApiInputs["auth"]["updateTimezone"] = {
      body: { timezone: "America/Los_Angeles", timezoneAutoDetected: false },
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    await call(apiRouter.auth.updateTimezone, input, { context })

    // Assert - Then
    const history = await getHistoryTest({
      superAdministrator: alice,
      entityTable: "User",
      entityId: alice.userId,
    })
    const output = new Set(history)
    const change = { action: "update", modifiedBy: alice.userId }
    const expected = new Set([
      {
        ...change,
        field: "timezone",
        oldValue: "Europe/Paris",
        newValue: "America/Los_Angeles",
      },
      { ...change, field: "timezoneAutoDetected", oldValue: true, newValue: false },
    ])
    assert.deepEqual(output, expected)
  })
})
