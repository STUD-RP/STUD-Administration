import { call, ORPCError } from "@orpc/server"
import type { Theme } from "@repo/models/AuthUser"
import { THEME_DEFAULT } from "@repo/models/AuthUser"
import assert from "node:assert/strict"
import { describe, it } from "bun:test"
import type { ApiInputs } from "../../../_test/utils.ts"
import { createAuthTest, getTestContext } from "../../../_test/utils.ts"
import { apiRouter } from "../../router.ts"

describe("auth.updateTheme", () => {
  it('should return "UNAUTHORIZED" when no authorization header is provided', async () => {
    // Arrange - Given
    const input: ApiInputs["auth"]["updateTheme"] = {
      body: { theme: "dark" },
      headers: {},
    }
    const context = getTestContext(input.headers)

    // Act - When
    const output = call(apiRouter.auth.updateTheme, input, { context })

    // Assert - Then
    const expected = new ORPCError("UNAUTHORIZED")
    await assert.rejects(output, expected)
  })

  it("should give a new user the default theme", async () => {
    // Arrange - Given
    const authTest = await createAuthTest()
    const input: ApiInputs["auth"]["get"] = {
      headers: { authorization: authTest.authorization },
    }
    const context = getTestContext(input.headers)

    // Act - When
    const output = await call(apiRouter.auth.get, input, { context })

    // Assert - Then
    const expected: Theme = THEME_DEFAULT
    assert.strictEqual(output.user.theme, expected)
  })

  it("should update the theme of the authenticated user only", async () => {
    // Arrange - Given
    const [alice, bob] = await Promise.all([createAuthTest(), createAuthTest()])
    const input: ApiInputs["auth"]["updateTheme"] = {
      body: { theme: "dark" },
      headers: { authorization: alice.authorization },
    }
    const context = getTestContext(input.headers)
    const aliceHeaders = { authorization: alice.authorization }
    const bobHeaders = { authorization: bob.authorization }

    // Act - When
    await call(apiRouter.auth.updateTheme, input, { context })
    const [aliceOutput, bobOutput] = await Promise.all([
      call(
        apiRouter.auth.get,
        { headers: aliceHeaders },
        { context: getTestContext(aliceHeaders) },
      ),
      call(apiRouter.auth.get, { headers: bobHeaders }, { context: getTestContext(bobHeaders) }),
    ])

    // Assert - Then
    const output = { alice: aliceOutput.user.theme, bob: bobOutput.user.theme }
    const expected: Record<"alice" | "bob", Theme> = { alice: "dark", bob: THEME_DEFAULT }
    assert.deepEqual(output, expected)
  })

  it("should overwrite a previously chosen theme", async () => {
    // Arrange - Given
    const authTest = await createAuthTest()
    const headers = { authorization: authTest.authorization }
    const context = getTestContext(headers)
    const themes: Array<ApiInputs["auth"]["updateTheme"]> = [
      { body: { theme: "dark" }, headers },
      { body: { theme: "light" }, headers },
    ]

    // Act - When
    for (const input of themes) {
      await call(apiRouter.auth.updateTheme, input, { context })
    }
    const output = await call(apiRouter.auth.get, { headers }, { context })

    // Assert - Then
    const expected: Theme = "light"
    assert.strictEqual(output.user.theme, expected)
  })

  it("should reject a theme outside the theme enum", async () => {
    // Arrange - Given
    const authTest = await createAuthTest()
    const input = {
      body: { theme: "sepia" },
      headers: { authorization: authTest.authorization },
    } as unknown as ApiInputs["auth"]["updateTheme"]
    const context = getTestContext(input.headers)

    // Act - When
    const output = call(apiRouter.auth.updateTheme, input, { context })

    // Assert - Then
    const expected = { code: "BAD_REQUEST" }
    await assert.rejects(output, expected)
  })
})
