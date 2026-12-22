import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"
import { describe, it } from "bun:test"
import { MIGRATIONS } from "../_migrations.ts"

const getMigrationFileNamesTest = async (): Promise<string[]> => {
  const fileNames = await fs.promises.readdir(new URL("..", import.meta.url))
  return fileNames
    .filter((fileName) => {
      return !fileName.startsWith("_")
    })
    .map((fileName) => {
      return path.parse(fileName).name
    })
    .toSorted()
}

describe("MIGRATIONS", () => {
  it("should list one migration per file of the migrations folder, named after its file", async () => {
    // Arrange - Given
    const input = await getMigrationFileNamesTest()

    // Act - When
    const output = Object.keys(MIGRATIONS).toSorted()

    // Assert - Then
    const expected = input
    assert.deepEqual(output, expected)
  })
})
