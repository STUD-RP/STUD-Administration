import { QueueManager, Worker } from "@boringnode/queue"
import { kysely } from "@boringnode/queue/drivers/kysely_adapter"
import type { AdapterFactory } from "@boringnode/queue/types"
import type { Kysely } from "kysely"
import { registerJobs } from "../jobs/_jobs.ts"
import { DATABASE_DIALECT } from "./database/configuration.ts"
import { database } from "./database/database.ts"
import type { Database } from "./database/types.ts"

/**
 * A job dispatched with the adapter of a transaction is saved, and runs, only if that transaction commits.
 */
export const queueAdapter = (connection: Kysely<Database>): AdapterFactory => {
  return kysely(connection, { dialect: DATABASE_DIALECT })
}

const queueAdapters = {
  database: queueAdapter(database),
}

let queueWorker: Worker | null = null
let queueWorkerPromise: Promise<void> | null = null

export const queueInit = async (): Promise<void> => {
  registerJobs()
  await QueueManager.init({
    default: "database",
    adapters: queueAdapters,
  })
}

export const queueStartWorker = async (): Promise<void> => {
  queueWorker = new Worker({
    default: "database",
    adapters: queueAdapters,
    worker: {
      gracefulShutdown: false,
    },
  })
  queueWorkerPromise = queueWorker.start()
}

export const queueDestroy = async (): Promise<void> => {
  if (queueWorker != null) {
    await queueWorker.stop()
    await queueWorkerPromise
    queueWorker = null
    queueWorkerPromise = null
  }
  await QueueManager.destroy()
}
