import { Job, Locator } from "@boringnode/queue"
import type { JobOptions } from "@boringnode/queue/types"
import assert from "node:assert/strict"
import { beforeEach, describe, it } from "bun:test"
import { runInTransactionTest, runQueuedJobsTest } from "../_test/utils.ts"
import { queueAdapter } from "./queueAdapter.ts"

interface RecordAttemptJobPayload {
  name: string
  failuresCount: number
}

const attempts: string[] = []

class RecordAttemptJob extends Job<RecordAttemptJobPayload> {
  public static override options = {
    name: "RecordAttemptJob",
    maxRetries: 3,
    removeOnComplete: true,
    removeOnFail: true,
  } satisfies JobOptions

  public async execute(): Promise<void> {
    const { name, failuresCount } = this.payload
    attempts.push(name)
    if (attempts.length <= failuresCount) {
      throw new Error(`Attempt ${attempts.length} of "${name}" fails.`)
    }
  }
}

describe("queue", () => {
  beforeEach(() => {
    attempts.length = 0
    Locator.register<Job>(RecordAttemptJob.options.name, RecordAttemptJob)
  })

  it("should run a dispatched job once", async () => {
    // Arrange - Given
    const input: RecordAttemptJobPayload = { name: "invitation", failuresCount: 0 }
    await RecordAttemptJob.dispatch(input)

    // Act - When
    await runQueuedJobsTest()

    // Assert - Then
    const output = attempts
    const expected = [input.name]
    assert.deepEqual(output, expected)
  })

  it("should run a failing job again until it succeeds", async () => {
    // Arrange - Given
    const input: RecordAttemptJobPayload = {
      name: "invitation",
      failuresCount: RecordAttemptJob.options.maxRetries,
    }
    await RecordAttemptJob.dispatch(input)

    // Act - When
    await runQueuedJobsTest()

    // Assert - Then
    const output = attempts.length
    const expected = input.failuresCount + 1
    assert.strictEqual(output, expected)
  })

  it("should give up on a job that fails more than the maximum number of retries", async () => {
    // Arrange - Given
    const input: RecordAttemptJobPayload = {
      name: "invitation",
      failuresCount: RecordAttemptJob.options.maxRetries + 1,
    }
    await RecordAttemptJob.dispatch(input)

    // Act - When
    await runQueuedJobsTest()

    // Assert - Then
    const output = attempts.length
    const expected = RecordAttemptJob.options.maxRetries + 1
    assert.strictEqual(output, expected)
  })

  it("should run a job dispatched in a transaction that commits", async () => {
    // Arrange - Given
    const input: RecordAttemptJobPayload = { name: "invitation", failuresCount: 0 }
    await runInTransactionTest(async (transaction) => {
      await RecordAttemptJob.dispatch(input).with(queueAdapter(transaction))
    })

    // Act - When
    await runQueuedJobsTest()

    // Assert - Then
    const output = attempts
    const expected = [input.name]
    assert.deepEqual(output, expected)
  })

  it("should never run a job dispatched in a transaction that rolls back", async () => {
    // Arrange - Given
    const input: RecordAttemptJobPayload = { name: "invitation", failuresCount: 0 }
    const transactionError = new Error("The transaction rolls back.")
    const transactionRolledBack = runInTransactionTest(async (transaction) => {
      await RecordAttemptJob.dispatch(input).with(queueAdapter(transaction))
      throw transactionError
    })
    await assert.rejects(transactionRolledBack, transactionError)

    // Act - When
    await runQueuedJobsTest()

    // Assert - Then
    const output = attempts
    const expected: string[] = []
    assert.deepEqual(output, expected)
  })
})
