import { database } from "./database/database.ts"
import { queueDestroy } from "./queue.ts"

let isDraining = false

export const getIsDraining = (): boolean => {
  return isDraining
}

export const startDraining = (): void => {
  isDraining = true
}

export const cleanup = async (): Promise<void> => {
  try {
    await queueDestroy()
  } finally {
    await database.destroy()
  }
}
