import type { HealthStatus } from "@repo/models/Health"
import { calculateMillisecondsFromDuration } from "@repo/utils/date"
import { setTimeout } from "node:timers/promises"
import { getIsDraining } from "./cleanup.ts"
import { database } from "./database/database.ts"

export const ROUTE_HEALTH = "/health"

const DATABASE_ANSWER_TIMEOUT_MS = calculateMillisecondsFromDuration({
  duration: { amount: 3, unit: "second" },
})

const getIsDatabaseAnswering = async (): Promise<boolean> => {
  try {
    await database
      .selectNoFrom((expression) => {
        return expression.lit(1).as("ping")
      })
      .executeTakeFirstOrThrow()
    return true
  } catch {
    return false
  }
}

export const getHealthStatus = async (): Promise<HealthStatus> => {
  if (getIsDraining()) {
    return "DOWN"
  }
  const isDatabaseReachable = await Promise.race([
    getIsDatabaseAnswering(),
    setTimeout(DATABASE_ANSWER_TIMEOUT_MS, false),
  ])
  return isDatabaseReachable ? "UP" : "DOWN"
}
