import assert from "node:assert/strict"
import { beforeEach, describe, it, mock, spyOn } from "bun:test"
import {
  assertUnreachable,
  createConcurrencyLimit,
  handleJob,
  noop,
  runIndependentTasks,
} from "../function.ts"

describe("function", () => {
  describe("noop", () => {
    it("should return undefined and not throw", () => {
      // Act - When
      const output = noop()

      // Assert - Then
      const expected = undefined
      assert.strictEqual(output, expected)
    })
  })

  describe("assertUnreachable", () => {
    it("should throw with the unexpected value", () => {
      // Arrange - Given
      const input = "unexpected" as never

      // Act - When
      const output = (): never => {
        return assertUnreachable(input)
      }

      // Assert - Then
      const expected = new Error("Unreachable value: unexpected")
      assert.throws(output, expected)
    })
  })

  describe("createConcurrencyLimit", () => {
    it("should never run more tasks at once than the concurrency max", async () => {
      // Arrange - Given
      const concurrencyMax = 2
      const limit = createConcurrencyLimit(concurrencyMax)
      let runningCount = 0
      let runningCountMax = 0
      const runTask = async (): Promise<void> => {
        runningCount += 1
        runningCountMax = Math.max(runningCountMax, runningCount)
        await Promise.resolve()
        runningCount -= 1
      }

      // Act - When
      await Promise.all(
        Array.from({ length: concurrencyMax * 3 }, async () => {
          await limit(runTask)
        }),
      )

      // Assert - Then
      const expected = concurrencyMax
      assert.strictEqual(runningCountMax, expected)
    })

    it("should start the waiting tasks in call order", async () => {
      // Arrange - Given
      const limit = createConcurrencyLimit(1)
      const startedTaskIndexes: number[] = []
      const input = [0, 1, 2, 3]

      // Act - When
      await Promise.all(
        input.map(async (taskIndex) => {
          await limit(async () => {
            startedTaskIndexes.push(taskIndex)
            await Promise.resolve()
          })
        }),
      )

      // Assert - Then
      const expected = input
      assert.deepStrictEqual(startedTaskIndexes, expected)
    })

    it("should reject with the task error and still run the waiting tasks", async () => {
      // Arrange - Given
      const limit = createConcurrencyLimit(1)
      const error = new Error("task error")

      // Act - When
      const output = await Promise.allSettled([
        limit(async () => {
          throw error
        }),
        limit(async () => {
          return "next task"
        }),
      ])

      // Assert - Then
      const expected = [
        { status: "rejected", reason: error },
        { status: "fulfilled", value: "next task" },
      ]
      assert.deepStrictEqual(output, expected)
    })

    it("should throw when the concurrency max is not a positive integer", () => {
      // Arrange - Given
      const input = 0

      // Act - When
      const output = (): void => {
        createConcurrencyLimit(input)
      }

      // Assert - Then
      const expected = new Error('The "concurrencyMax" must be a positive integer, got "0".')
      assert.throws(output, expected)
    })
  })

  describe("handleJob", () => {
    beforeEach(() => {
      mock.restore()
    })

    it("should return the result on success", async () => {
      // Arrange - Given
      spyOn(console, "log").mockImplementation(() => {})
      const input = {
        name: "test-job",
        handler: async () => {
          return { result: 42 }
        },
      }

      // Act - When
      const output = await handleJob(input)

      // Assert - Then
      const expected = { result: 42 }
      assert.deepStrictEqual(output, expected)
    })

    it("should return undefined when the handler has no result", async () => {
      // Arrange - Given
      spyOn(console, "log").mockImplementation(() => {})
      const input = {
        name: "test-job",
        handler: async () => {},
      }

      // Act - When
      const output = await handleJob(input)

      // Assert - Then
      const expected = { result: undefined }
      assert.deepStrictEqual(output, expected)
    })

    it("should return undefined when the handler throws an error", async () => {
      // Arrange - Given
      spyOn(console, "log").mockImplementation(() => {})
      spyOn(console, "error").mockImplementation(() => {})
      const input = {
        name: "test-job",
        handler: async () => {
          throw new Error("test error")
        },
      }

      // Act - When
      const output = await handleJob(input)

      // Assert - Then
      const expected = undefined
      assert.strictEqual(output.result, expected)
      assert.ok(output.error instanceof Error)
      assert.strictEqual(output.error.message, "test error")
    })

    it("should log additional information when provided", async () => {
      // Arrange - Given
      const logMessages: string[] = []
      spyOn(console, "log").mockImplementation((...args: unknown[]) => {
        const message = args[0]
        if (typeof message === "string") {
          logMessages.push(message)
        }
      })
      const input = {
        name: "test-job",
        handler: async () => {
          return { additionalInformation: "processed 5 items" }
        },
      }

      // Act - When
      await handleJob(input)

      // Assert - Then
      const doneMessage = logMessages.find((message) => {
        return message.includes("done in")
      })
      assert.ok(doneMessage != null)
      assert.ok(doneMessage.includes("(processed 5 items)"))
    })

    it("should log a start message containing the job name and ellipsis", async () => {
      // Arrange - Given
      const logMessages: string[] = []
      spyOn(console, "log").mockImplementation((...args: unknown[]) => {
        const message = args[0]
        if (typeof message === "string") {
          logMessages.push(message)
        }
      })
      const input = {
        name: "unique-start-name",
        handler: async () => {},
      }

      // Act - When
      await handleJob(input)

      // Assert - Then
      const startMessage = logMessages.find((message) => {
        return message.includes("unique-start-name...")
      })
      assert.ok(startMessage != null)
    })

    it("should log a done message without parentheses when no additional information is provided", async () => {
      // Arrange - Given
      const logMessages: string[] = []
      spyOn(console, "log").mockImplementation((...args: unknown[]) => {
        const message = args[0]
        if (typeof message === "string") {
          logMessages.push(message)
        }
      })
      const input = {
        name: "test-job",
        handler: async () => {
          return { result: 1 }
        },
      }

      // Act - When
      await handleJob(input)

      // Assert - Then
      const doneMessage = logMessages.find((message) => {
        return message.includes("done in")
      })
      assert.ok(doneMessage != null)
      assert.ok(!doneMessage.includes("Stryker"))
      assert.ok(/done in [^(]*$/u.test(doneMessage))
    })

    it("should log elapsed time as the difference between end and start, not their sum", async () => {
      // Arrange - Given
      const logMessages: string[] = []
      spyOn(console, "log").mockImplementation((...args: unknown[]) => {
        const message = args[0]
        if (typeof message === "string") {
          logMessages.push(message)
        }
      })
      let nowCallCount = 0
      spyOn(performance, "now").mockImplementation(() => {
        nowCallCount += 1
        return nowCallCount === 1 ? 1_000_000 : 1_000_500
      })
      const input = {
        name: "elapsed-job",
        handler: async () => {},
      }

      // Act - When
      await handleJob(input)

      // Assert - Then
      const doneMessage = logMessages.find((message) => {
        return message.includes("done in")
      })
      assert.ok(doneMessage != null)
      assert.ok(doneMessage.includes("done in 500ms"))
    })

    it("should log an error message containing the job name and 'Error:' on failure", async () => {
      // Arrange - Given
      spyOn(console, "log").mockImplementation(() => {})
      const errorMessages: string[] = []
      spyOn(console, "error").mockImplementation((...args: unknown[]) => {
        const message = args[0]
        if (typeof message === "string") {
          errorMessages.push(message)
        }
      })
      const input = {
        name: "unique-error-name",
        handler: async () => {
          throw new Error("boom")
        },
      }

      // Act - When
      await handleJob(input)

      // Assert - Then
      const errorMessage = errorMessages.find((message) => {
        return message.includes("unique-error-name Error:")
      })
      assert.ok(errorMessage != null)
    })
  })

  describe("runIndependentTasks", () => {
    beforeEach(() => {
      mock.restore()
    })

    it("should run every task even when another one fails, and resolve", async () => {
      // Arrange - Given
      spyOn(console, "error").mockImplementation(() => {})
      const ranTaskNames: string[] = []
      const input = {
        failingEmail: async () => {
          throw new Error("Queue unavailable.")
        },
        publish: async () => {
          ranTaskNames.push("publish")
        },
      }

      // Act - When
      const output = runIndependentTasks(input)

      // Assert - Then
      await assert.doesNotReject(output)
      const expected = ["publish"]
      assert.deepEqual(ranTaskNames, expected)
    })

    it("should log the name of the failed task", async () => {
      // Arrange - Given
      const consoleErrorSpy = spyOn(console, "error").mockImplementation(() => {})
      const error = new Error("Queue unavailable.")
      const input = {
        refundJob: async () => {
          throw error
        },
      }

      // Act - When
      await runIndependentTasks(input)

      // Assert - Then
      const expected = ['Failed the "refundJob" task:', error]
      assert.deepEqual(consoleErrorSpy.mock.calls.at(-1), expected)
    })
  })
})
