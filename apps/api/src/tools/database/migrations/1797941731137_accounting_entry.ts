import type { Kysely } from "kysely"
import { sql } from "kysely"

export const up = async (database: Kysely<any>): Promise<void> => {
  await database.schema
    .createType("AccountingJournal")
    .asEnum(["purchase", "supplierPayment", "sale", "customerPayment", "miscellaneous"])
    .execute()

  await database.schema
    .createTable("AccountingEntry")
    .addColumn("id", "uuid", (column) => {
      return column.notNull().primaryKey()
    })
    .addColumn("associationId", "uuid", (column) => {
      return column.notNull().references("Association.id")
    })
    .addColumn("journal", sql`"AccountingJournal"`, (column) => {
      return column.notNull()
    })
    .addColumn("date", "date", (column) => {
      return column.notNull()
    })
    .addColumn("totalDebitCents", "integer", (column) => {
      return column.notNull()
    })
    .addColumn("totalDebitCurrency", sql`"Currency"`, (column) => {
      return column.notNull()
    })
    .execute()

  await database.schema
    .createIndex("AccountingEntry_associationId_date_index")
    .on("AccountingEntry")
    .columns(["associationId", "date"])
    .execute()
}

export const down = async (database: Kysely<any>): Promise<void> => {
  await database.schema.dropTable("AccountingEntry").execute()
  await database.schema.dropType("AccountingJournal").execute()
}
