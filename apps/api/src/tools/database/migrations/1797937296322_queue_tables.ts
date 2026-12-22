import { KyselyQueueSchemaService } from "@boringnode/queue/drivers/kysely_adapter"
import type { Kysely } from "kysely"
import { DATABASE_DIALECT } from "../configuration.ts"

export const up = async (database: Kysely<any>): Promise<void> => {
  const queueSchema = new KyselyQueueSchemaService(database, { dialect: DATABASE_DIALECT })
  await queueSchema.createJobsTable()
  await queueSchema.createSchedulesTable()
}

export const down = async (database: Kysely<any>): Promise<void> => {
  const queueSchema = new KyselyQueueSchemaService(database, { dialect: DATABASE_DIALECT })
  await queueSchema.dropSchedulesTable()
  await queueSchema.dropJobsTable()
}
