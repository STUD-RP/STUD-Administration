import type { Timezone } from "@repo/models/I18n"
import { sql } from "kysely"
import { database } from "../tools/database/database.ts"

export const TIMEZONE_DECISION_RECORD_PATH =
  "docs/adr/0001-user-timezones-are-stored-under-their-listed-name.md"

export const listDatabaseTimezonesTest = async (): Promise<Timezone[]> => {
  const { rows } = await sql<{ name: Timezone }>`select "name" from pg_timezone_names`.execute(
    database,
  )
  return rows.map((row) => {
    return row.name
  })
}
