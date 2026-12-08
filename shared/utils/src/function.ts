import { prettyMilliseconds } from "./date.ts"

export const noop = (): void => {}

export const assertUnreachable = (value: never): never => {
  throw new Error(`Unreachable value: ${String(value)}`)
}

/**
 * Runs every task in parallel. A failed task is logged with its name, and never fails the other tasks nor the caller.
 */
export const runIndependentTasks = async (
  tasks: Record<string, () => Promise<unknown>>,
): Promise<void> => {
  const taskEntries = Object.entries(tasks)
  const results = await Promise.allSettled(
    taskEntries.map(async ([, task]) => {
      return await task()
    }),
  )
  for (const [index, result] of results.entries()) {
    if (result.status === "rejected") {
      const taskName = taskEntries[index]?.[0]
      console.error(`Failed the "${taskName}" task:`, result.reason)
    }
  }
}

export type ConcurrencyLimit = <Output>(task: () => Promise<Output>) => Promise<Output>

export const createConcurrencyLimit = (concurrencyMax: number): ConcurrencyLimit => {
  if (!Number.isInteger(concurrencyMax) || concurrencyMax < 1) {
    throw new Error(`The "concurrencyMax" must be a positive integer, got "${concurrencyMax}".`)
  }
  let runningCount = 0
  const waitingStarts: Array<() => void> = []
  return async (task) => {
    if (runningCount < concurrencyMax) {
      runningCount += 1
    } else {
      await new Promise<void>((resolve) => {
        waitingStarts.push(resolve)
      })
    }
    try {
      return await task()
    } finally {
      const startNextTask = waitingStarts.shift()
      if (startNextTask == null) {
        runningCount -= 1
      } else {
        startNextTask()
      }
    }
  }
}

export interface HandleJobInput<T> {
  handler: () => Promise<{ additionalInformation?: string; result?: T } | void>
  name: string
}

export interface JobOutcome<T = undefined> {
  result: T | undefined
  error?: unknown
}

export const handleJob = async <T>(input: HandleJobInput<T>): Promise<JobOutcome<T>> => {
  console.log(`[${new Date().toString()}] ${input.name}...`)
  const beforeTimeMs = performance.now()
  try {
    const output = await input.handler()
    const afterTimeMs = performance.now()
    const elapsedTimeMs = afterTimeMs - beforeTimeMs
    console.log(
      `[${new Date().toString()}] ${input.name} done in ${prettyMilliseconds(elapsedTimeMs)}${
        output?.additionalInformation == null ? "" : ` (${output.additionalInformation})`
      }`,
    )
    console.log()
    return { result: output?.result }
  } catch (error) {
    console.error(`[${new Date().toString()}] ${input.name} Error:`)
    console.error(error)
    return { result: undefined, error }
  }
}
