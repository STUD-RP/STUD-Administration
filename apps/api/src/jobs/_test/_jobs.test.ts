import { Locator } from "@boringnode/queue"
import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"
import { describe, it } from "bun:test"
import { queueInit } from "../../tools/queue.ts"
import { JOBS } from "../_jobs.ts"

const getJobFileNamesTest = async (): Promise<string[]> => {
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

describe("JOBS", () => {
  it("should list one job per file of the jobs folder, named after its file", async () => {
    // Arrange - Given
    const input = await getJobFileNamesTest()

    // Act - When
    const output = JOBS.map((job) => {
      return job.options.name
    }).toSorted()

    // Assert - Then
    const expected = input
    assert.deepEqual(output, expected)
  })

  it("should register every listed job under its name when the queue starts", async () => {
    // Arrange - Given
    Locator.clear()

    // Act - When
    await queueInit()

    // Assert - Then
    const output = JOBS.map((job) => {
      return Locator.get(job.options.name)
    })
    const expected = JOBS
    assert.deepEqual(output, expected)
  })
})
