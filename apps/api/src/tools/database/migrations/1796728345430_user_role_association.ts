import type { Kysely } from "kysely"
import { sql } from "kysely"

export const up = async (database: Kysely<any>): Promise<void> => {
  await sql`CREATE EXTENSION IF NOT EXISTS "unaccent"`.execute(database)

  await database.schema
    .createType("UserRole")
    .asEnum(["superAdministrator", "associationAdministrator"])
    .execute()

  await database.schema
    .alterTable("User")
    .addColumn("role", sql`"UserRole"`, (column) => {
      return column.notNull().defaultTo("superAdministrator")
    })
    .execute()
  await database.schema
    .alterTable("User")
    .alterColumn("role", (column) => {
      return column.dropDefault()
    })
    .execute()

  await database.schema
    .createTable("Association")
    .addColumn("id", "uuid", (column) => {
      return column
        .notNull()
        .primaryKey()
        .defaultTo(sql`uuidv7()`)
    })
    .addColumn("name", "varchar(100)", (column) => {
      return column.notNull().unique()
    })
    .execute()

  await database.schema
    .createTable("UserAssociation")
    .addColumn("userId", "uuid", (column) => {
      return column.notNull().references("User.id").onDelete("cascade")
    })
    .addColumn("associationId", "uuid", (column) => {
      return column.notNull().references("Association.id").onDelete("cascade")
    })
    .addPrimaryKeyConstraint("UserAssociation_pkey", ["userId", "associationId"])
    .execute()

  await database.schema
    .createIndex("UserAssociation_associationId_index")
    .on("UserAssociation")
    .column("associationId")
    .execute()
}

export const down = async (database: Kysely<any>): Promise<void> => {
  await database.schema.dropTable("UserAssociation").ifExists().execute()
  await database.schema.dropTable("Association").ifExists().execute()
  await database.schema.alterTable("User").dropColumn("role").execute()
  await database.schema.dropType("UserRole").ifExists().execute()
  await sql`DROP EXTENSION IF EXISTS "unaccent"`.execute(database)
}
