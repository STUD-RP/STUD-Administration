import type { Kysely } from "kysely"
import { sql } from "kysely"

export const up = async (database: Kysely<any>): Promise<void> => {
  await database.schema
    .alterTable("Association")
    .addColumn("createdAt", "timestamptz", (column) => {
      return column.notNull().defaultTo(sql`now()`)
    })
    .execute()

  await database
    .updateTable("Association")
    .from("LogData")
    .set((expression) => {
      return { createdAt: expression.ref("LogData.modifiedAt") }
    })
    .whereRef("LogData.entityId", "=", "Association.id")
    .where("LogData.table", "=", "Association")
    .where("LogData.action", "=", "create")
    .execute()
}

export const down = async (database: Kysely<any>): Promise<void> => {
  await database.schema.alterTable("Association").dropColumn("createdAt").execute()
}
