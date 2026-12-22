import type { Kysely } from "kysely"

export const up = async (database: Kysely<any>): Promise<void> => {
  await database.schema
    .createTable("EventReceived")
    .addColumn("id", "uuid", (column) => {
      return column.notNull().primaryKey()
    })
    .addColumn("type", "text", (column) => {
      return column.notNull()
    })
    .addColumn("receivedAt", "timestamptz", (column) => {
      return column.notNull()
    })
    .addColumn("handledAt", "timestamptz")
    .execute()
}

export const down = async (database: Kysely<any>): Promise<void> => {
  await database.schema.dropTable("EventReceived").execute()
}
