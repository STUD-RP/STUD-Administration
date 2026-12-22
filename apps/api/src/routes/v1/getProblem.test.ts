import { ORPCError } from "@orpc/server"
import assert from "node:assert/strict"
import { describe, it } from "bun:test"
import { getProblemDescription } from "./getProblem.ts"

describe("getProblemDescription", () => {
  for (const [description, input] of [
    ["an error", new Error("password of the database")],
    ["an internal error", new ORPCError("INTERNAL_SERVER_ERROR", { message: "database" })],
    ["an unknown error code", new ORPCError("TEAPOT", { status: 418, message: "database" })],
  ] as const) {
    it(`should never reveal the details of ${description}`, () => {
      // Arrange - Given

      // Act - When
      const output = getProblemDescription(input)

      // Assert - Then
      const expected = {
        type: "https://docs.studrp.example/errors/internal",
        title: "Erreur interne",
        status: 500,
        detail: "An unexpected error occurred.",
      }
      assert.deepEqual(output, expected)
    })
  }
})
