import type { Kysely } from "kysely"
import { sql } from "kysely"

export const up = async (database: Kysely<any>): Promise<void> => {
  await database.schema
    .createIndex("LogData_modifiedAt_id_index")
    .on("LogData")
    .columns([sql`"modifiedAt" desc nulls last`, "id desc"])
    .execute()
}

export const down = async (database: Kysely<any>): Promise<void> => {
  await database.schema.dropIndex("LogData_modifiedAt_id_index").ifExists().execute()
}
