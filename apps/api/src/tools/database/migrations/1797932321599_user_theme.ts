import type { Kysely } from "kysely"
import { sql } from "kysely"

export const up = async (database: Kysely<any>): Promise<void> => {
  await database.schema.createType("Theme").asEnum(["system", "light", "dark"]).execute()
  await database.schema
    .alterTable("User")
    .addColumn("theme", sql`"Theme"`, (column) => {
      return column.notNull().defaultTo("system")
    })
    .execute()
}

export const down = async (database: Kysely<any>): Promise<void> => {
  await database.schema.alterTable("User").dropColumn("theme").execute()
  await database.schema.dropType("Theme").execute()
}
