import type { Kysely } from "kysely"
import { sql } from "kysely"

export const up = async (database: Kysely<any>): Promise<void> => {
  await database.schema
    .createType("TicketStatus")
    .asEnum(["open", "inProgress", "waitingCustomer", "resolved"])
    .execute()
  await database.schema
    .createType("TicketCategory")
    .asEnum(["payment", "accounting", "access", "bug", "other"])
    .execute()
  await database.schema.createType("TicketPriority").asEnum(["low", "normal", "high"]).execute()

  await database.schema
    .createTable("Ticket")
    .addColumn("id", "uuid", (column) => {
      return column
        .notNull()
        .primaryKey()
        .defaultTo(sql`uuidv7()`)
    })
    .addColumn("associationId", "uuid", (column) => {
      return column.notNull().references("Association.id").onDelete("cascade")
    })
    .addColumn("subject", "varchar(200)", (column) => {
      return column.notNull()
    })
    .addColumn("category", sql`"TicketCategory"`, (column) => {
      return column.notNull()
    })
    .addColumn("priority", sql`"TicketPriority"`, (column) => {
      return column.notNull()
    })
    .addColumn("status", sql`"TicketStatus"`, (column) => {
      return column.notNull().defaultTo("open")
    })
    .addColumn("authorId", "uuid", (column) => {
      return column.notNull()
    })
    .addColumn("createdAt", "timestamptz", (column) => {
      return column.notNull()
    })
    .execute()
  await database.schema
    .createIndex("Ticket_associationId_createdAt_index")
    .on("Ticket")
    .columns(["associationId", "createdAt desc"])
    .execute()

  await database.schema
    .createTable("TicketMessage")
    .addColumn("id", "uuid", (column) => {
      return column
        .notNull()
        .primaryKey()
        .defaultTo(sql`uuidv7()`)
    })
    .addColumn("ticketId", "uuid", (column) => {
      return column.notNull().references("Ticket.id").onDelete("cascade")
    })
    .addColumn("authorId", "uuid", (column) => {
      return column.notNull()
    })
    .addColumn("body", "text", (column) => {
      return column.notNull()
    })
    .addColumn("sentAt", "timestamptz", (column) => {
      return column.notNull()
    })
    .execute()
  await database.schema
    .createIndex("TicketMessage_ticketId_sentAt_index")
    .on("TicketMessage")
    .columns(["ticketId", "sentAt"])
    .execute()
}

export const down = async (database: Kysely<any>): Promise<void> => {
  await database.deleteFrom("LogData").where("table", "=", "Ticket").execute()
  await database.schema.dropTable("TicketMessage").execute()
  await database.schema.dropTable("Ticket").execute()
  await database.schema.dropType("TicketPriority").execute()
  await database.schema.dropType("TicketCategory").execute()
  await database.schema.dropType("TicketStatus").execute()
}
