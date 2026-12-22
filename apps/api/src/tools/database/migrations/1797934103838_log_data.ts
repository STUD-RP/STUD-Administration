import type { Kysely } from "kysely"
import { sql } from "kysely"

export const up = async (database: Kysely<any>): Promise<void> => {
  await database.schema.createType("LogAction").asEnum(["create", "update"]).execute()

  await database.schema
    .createTable("LogData")
    .addColumn("id", "uuid", (column) => {
      return column
        .notNull()
        .primaryKey()
        .defaultTo(sql`uuidv7()`)
    })
    .addColumn("table", "text", (column) => {
      return column.notNull()
    })
    .addColumn("entityId", "uuid", (column) => {
      return column.notNull()
    })
    .addColumn("action", sql`"LogAction"`, (column) => {
      return column.notNull()
    })
    .addColumn("field", "text")
    .addColumn("oldValue", "jsonb")
    .addColumn("newValue", "jsonb")
    .addColumn("modifiedBy", "uuid", (column) => {
      return column.references("User.id").onDelete("set null")
    })
    .addColumn("modifiedAt", "timestamptz", (column) => {
      return column.notNull().defaultTo(sql`now()`)
    })
    .addCheckConstraint("LogData_field_check", sql`("action" = 'update') = ("field" IS NOT NULL)`)
    .execute()

  await database.schema
    .createIndex("LogData_table_entityId_modifiedAt_index")
    .on("LogData")
    .columns(["table", "entityId", "modifiedAt desc"])
    .execute()
  await database.schema
    .createIndex("LogData_modifiedBy_index")
    .on("LogData")
    .column("modifiedBy")
    .execute()
}

export const down = async (database: Kysely<any>): Promise<void> => {
  await database.schema.dropTable("LogData").ifExists().execute()
  await database.schema.dropType("LogAction").ifExists().execute()
}
