import type { Kysely } from "kysely"
import { sql } from "kysely"

export const up = async (database: Kysely<any>): Promise<void> => {
  await database.schema.createType("PaymentStatus").asEnum(["succeeded", "refunded"]).execute()

  await database.schema
    .createTable("Payment")
    .addColumn("id", "uuid", (column) => {
      return column.notNull().primaryKey()
    })
    .addColumn("associationId", "uuid", (column) => {
      return column.notNull().references("Association.id")
    })
    .addColumn("status", sql`"PaymentStatus"`, (column) => {
      return column.notNull()
    })
    .addColumn("amountCents", "integer", (column) => {
      return column.notNull()
    })
    .addColumn("commissionCents", "integer", (column) => {
      return column.notNull()
    })
    .addColumn("currency", sql`"Currency"`, (column) => {
      return column.notNull()
    })
    .addColumn("paidAt", "timestamptz")
    .addCheckConstraint("Payment_paidAt_check", sql`"status" = 'refunded' OR "paidAt" IS NOT NULL`)
    .execute()

  await database.schema
    .createIndex("Payment_associationId_paidAt_succeeded_index")
    .on("Payment")
    .columns(["associationId", "paidAt"])
    .where(sql.ref("status"), "=", "succeeded")
    .execute()
}

export const down = async (database: Kysely<any>): Promise<void> => {
  await database.schema.dropTable("Payment").execute()
  await database.schema.dropType("PaymentStatus").execute()
}
