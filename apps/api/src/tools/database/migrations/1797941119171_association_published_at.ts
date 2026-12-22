import type { Kysely } from "kysely"
import { sql } from "kysely"

export const up = async (database: Kysely<any>): Promise<void> => {
  await database.schema.alterTable("Association").addColumn("publishedAt", "timestamptz").execute()

  await database
    .updateTable("Association")
    .set({ publishedAt: sql`now()` })
    .execute()
}

export const down = async (database: Kysely<any>): Promise<void> => {
  await database.schema.alterTable("Association").dropColumn("publishedAt").execute()
}
