import { call, ORPCError } from "@orpc/server"
import type { AuthState } from "@repo/models/AuthUser"
import type { Duration } from "@repo/utils/date"
import { calculateDate } from "@repo/utils/date"
import assert from "node:assert/strict"
import { describe, it } from "bun:test"
import type { ApiInputs, CreateAuthTestOutput } from "../../../_test/utils.ts"
import {
  createAssociationTest,
  createAuthTest,
  getKeycloakTest,
  getTestContext,
} from "../../../_test/utils.ts"
import {
  USER_SESSION_REFRESH_INTERVAL,
  USER_SESSION_REFRESH_RETRY_DELAY,
} from "../../../domain/AuthUser/refreshUserSession.ts"
import { KEYCLOAK_FAKE_SESSION_DURATION } from "../../../tools/keycloakClient/KeycloakFakeClient.ts"
import { apiRouter } from "../../router.ts"

const getAuthAfter = async (user: CreateAuthTestOutput, duration: Duration): Promise<AuthState> => {
  const headers = { authorization: user.authorization }
  const now = calculateDate({ date: new Date(), duration })
  return await call(apiRouter.auth.get, { headers }, { context: getTestContext(headers, now) })
}

describe("auth.get", () => {
  it('should return "UNAUTHORIZED" when no authorization header is provided', async () => {
    // Arrange - Given
    const input: ApiInputs["auth"]["get"] = { headers: {} }
    const context = getTestContext(input.headers)

    // Act - When
    const output = call(apiRouter.auth.get, input, { context })

    // Assert - Then
    const expected = new ORPCError("UNAUTHORIZED")
    await assert.rejects(output, expected)
  })

  it("should return the authenticated user, never another one", async () => {
    // Arrange - Given
    const alice = await createAuthTest({ displayName: "Alice" })
    await createAuthTest({ displayName: "Bob" })
    const input: ApiInputs["auth"]["get"] = { headers: { authorization: alice.authorization } }
    const context = getTestContext(input.headers)

    // Act - When
    const output = await call(apiRouter.auth.get, input, { context })

    // Assert - Then
    const expected = { id: alice.userId, displayName: "Alice", email: alice.email }
    assert.deepEqual(
      { id: output.user.id, displayName: output.user.displayName, email: output.user.email },
      expected,
    )
  })

  describe("when the session is due for a refresh", () => {
    it("should not ask Keycloak before", async () => {
      // Arrange - Given
      const alice = await createAuthTest()

      // Act - When
      await getAuthAfter(alice, {
        amount: USER_SESSION_REFRESH_INTERVAL.amount - 1,
        unit: USER_SESSION_REFRESH_INTERVAL.unit,
      })

      // Assert - Then
      const output = getKeycloakTest().refreshesCount
      const expected = 0
      assert.strictEqual(output, expected)
    })

    it("should refresh once for the requests that arrive together, and answer them all", async () => {
      // Arrange - Given
      const requestsCount = 8
      const alice = await createAuthTest()

      // Act - When
      const authStates = await Promise.all(
        Array.from({ length: requestsCount }, async () => {
          return await getAuthAfter(alice, USER_SESSION_REFRESH_INTERVAL)
        }),
      )

      // Assert - Then
      const output = {
        answersCount: authStates.length,
        refreshesCount: getKeycloakTest().refreshesCount,
        sessionsCount: getKeycloakTest().sessionsCount,
      }
      const expected = { answersCount: requestsCount, refreshesCount: 1, sessionsCount: 1 }
      assert.deepEqual(output, expected)
    })

    it("should read the rights again", async () => {
      // Arrange - Given
      const cnamus = await createAssociationTest("CNAMUS")
      const alice = await createAuthTest({ associationIds: [cnamus.id] })
      const account = getKeycloakTest().getAccount(alice.userId)
      account.isStaff = true

      // Act - When
      const output = await getAuthAfter(alice, USER_SESSION_REFRESH_INTERVAL)

      // Assert - Then
      const expected = "superAdministrator"
      assert.strictEqual(output.user.role, expected)
    })

    it('should return "UNAUTHORIZED" to a person who lost their last right', async () => {
      // Arrange - Given
      const cnamus = await createAssociationTest("CNAMUS")
      const alice = await createAuthTest({ associationIds: [cnamus.id] })
      getKeycloakTest().getAccount(alice.userId).boardAssociationSlugs.clear()

      // Act - When
      const output = getAuthAfter(alice, USER_SESSION_REFRESH_INTERVAL)

      // Assert - Then
      const expected = new ORPCError("UNAUTHORIZED")
      await assert.rejects(output, expected)
    })

    it('should return "UNAUTHORIZED" when the Keycloak session is over', async () => {
      // Arrange - Given
      const alice = await createAuthTest()
      getKeycloakTest().endEverySession()

      // Act - When
      const output = getAuthAfter(alice, USER_SESSION_REFRESH_INTERVAL)

      // Assert - Then
      const expected = new ORPCError("UNAUTHORIZED")
      await assert.rejects(output, expected)
      await assert.rejects(getAuthAfter(alice, { amount: 0, unit: "second" }), expected)
    })

    it("should keep the user signed in while Keycloak is unreachable, then refresh", async () => {
      // Arrange - Given
      const alice = await createAuthTest()
      getKeycloakTest().isReachable = false

      // Act - When
      const output = await getAuthAfter(alice, USER_SESSION_REFRESH_INTERVAL)

      // Assert - Then
      const expected = alice.userId
      assert.strictEqual(output.user.id, expected)
      getKeycloakTest().isReachable = true
      await getAuthAfter(alice, {
        amount: USER_SESSION_REFRESH_INTERVAL.amount + USER_SESSION_REFRESH_RETRY_DELAY.amount,
        unit: USER_SESSION_REFRESH_INTERVAL.unit,
      })
      assert.strictEqual(getKeycloakTest().refreshesCount, 1)
    })

    it('should return "UNAUTHORIZED" once the session expired, even while Keycloak is unreachable', async () => {
      // Arrange - Given
      const alice = await createAuthTest()
      getKeycloakTest().isReachable = false

      // Act - When
      const output = getAuthAfter(alice, {
        amount: KEYCLOAK_FAKE_SESSION_DURATION.amount + 1,
        unit: KEYCLOAK_FAKE_SESSION_DURATION.unit,
      })

      // Assert - Then
      const expected = new ORPCError("UNAUTHORIZED")
      await assert.rejects(output, expected)
    })
  })
})
