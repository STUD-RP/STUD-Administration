import { QueueManager, Worker } from "@boringnode/queue"
import { registerJobs } from "../jobs/_jobs.ts"
import { database } from "./database/database.ts"
import { queueAdapter } from "./queueAdapter.ts"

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
