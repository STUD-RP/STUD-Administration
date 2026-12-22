import type { Kysely } from "kysely"
import { sql } from "kysely"

export const up = async (database: Kysely<any>): Promise<void> => {
  await database.schema.dropTable("UserAccountSession").execute()
  await database.schema.dropTable("UserAccount").execute()
  await database.schema.dropType("UserAccountProvider").execute()

  await database.schema
    .alterTable("User")
    .dropColumn("emailPending")
    .dropColumn("emailPendingToken")
    .dropColumn("emailPendingTokenExpirationDate")
    .dropColumn("passwordResetToken")
    .dropColumn("passwordResetTokenExpirationDate")
    .addColumn("lastConnectionAt", "timestamptz")
    .addColumn("lastConnectionOperatingSystemName", "text")
    .addColumn("lastConnectionBrowserName", "text")
    .alterColumn("id", (column) => {
      return column.dropDefault()
    })
    .alterColumn("displayName", (column) => {
      return column.setDataType("varchar(511)")
    })
    .execute()

  await database.schema
    .createTable("UserSession")
    .modifyFront(sql`UNLOGGED`)
    .addColumn("id", "uuid", (column) => {
      return column
        .notNull()
        .primaryKey()
        .defaultTo(sql`uuidv7()`)
    })
    .addColumn("userId", "uuid", (column) => {
      return column.notNull().references("User.id").onDelete("cascade")
    })
    .addColumn("tokenHash", "text", (column) => {
      return column.notNull().unique()
    })
    .addColumn("refreshTokenEncrypted", "text", (column) => {
      return column.notNull()
    })
    .addColumn("operatingSystemName", "text")
    .addColumn("browserName", "text")
    .addColumn("refreshAt", "timestamptz", (column) => {
      return column.notNull()
    })
    .addColumn("expiresAt", "timestamptz", (column) => {
      return column.notNull()
    })
    .execute()
  await database.schema
    .createIndex("UserSession_userId_index")
    .on("UserSession")
    .column("userId")
    .execute()
}

export const down = async (database: Kysely<any>): Promise<void> => {
  await database.schema.dropTable("UserSession").execute()

  await sql`UPDATE "User" SET "displayName" = left("displayName", 50)`.execute(database)
  await database.schema
    .alterTable("User")
    .dropColumn("lastConnectionAt")
    .dropColumn("lastConnectionOperatingSystemName")
    .dropColumn("lastConnectionBrowserName")
    .addColumn("emailPending", "varchar(255)", (column) => {
      return column.unique()
    })
    .addColumn("emailPendingToken", "uuid", (column) => {
      return column.unique()
    })
    .addColumn("emailPendingTokenExpirationDate", "timestamptz")
    .addColumn("passwordResetToken", "uuid", (column) => {
      return column.unique()
    })
    .addColumn("passwordResetTokenExpirationDate", "timestamptz")
    .alterColumn("id", (column) => {
      return column.setDefault(sql`uuidv7()`)
    })
    .alterColumn("displayName", (column) => {
      return column.setDataType("varchar(50)")
    })
    .execute()
  await database.schema
    .alterTable("User")
    .addCheckConstraint(
      "User_emailPendingToken_expiration",
      sql`("emailPendingToken" IS NULL) = ("emailPendingTokenExpirationDate" IS NULL)`,
    )
    .execute()
  await database.schema
    .alterTable("User")
    .addCheckConstraint(
      "User_passwordResetToken_expiration",
      sql`("passwordResetToken" IS NULL) = ("passwordResetTokenExpirationDate" IS NULL)`,
    )
    .execute()

  await database.schema.createType("UserAccountProvider").asEnum(["classic"]).execute()
  await database.schema
    .createTable("UserAccount")
    .addColumn("id", "uuid", (column) => {
      return column
        .notNull()
        .primaryKey()
        .defaultTo(sql`uuidv7()`)
    })
    .addColumn("userId", "uuid", (column) => {
      return column.notNull().references("User.id").onDelete("cascade")
    })
    .addColumn("provider", sql`"UserAccountProvider"`, (column) => {
      return column.notNull()
    })
    .addColumn("providerAccountId", "varchar", (column) => {
      return column.notNull()
    })
    .addColumn("information", "varchar", (column) => {
      return column.notNull()
    })
    .addUniqueConstraint("UserAccountUnique", ["provider", "providerAccountId"])
    .execute()
  await database.schema
    .createIndex("UserAccount_userId_index")
    .on("UserAccount")
    .column("userId")
    .execute()
  await database.schema
    .createTable("UserAccountSession")
    .modifyFront(sql`UNLOGGED`)
    .addColumn("id", "uuid", (column) => {
      return column
        .notNull()
        .primaryKey()
        .defaultTo(sql`uuidv7()`)
    })
    .addColumn("userAccountId", "uuid", (column) => {
      return column.notNull().references("UserAccount.id").onDelete("cascade")
    })
    .addColumn("information", "jsonb")
    .addColumn("lastUsed", "timestamptz", (column) => {
      return column.notNull().defaultTo(sql`now()`)
    })
    .execute()
  await database.schema
    .createIndex("UserAccountSession_userAccountId_index")
    .on("UserAccountSession")
    .column("userAccountId")
    .execute()
}
