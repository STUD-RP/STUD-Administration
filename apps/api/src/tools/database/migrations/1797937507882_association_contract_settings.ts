import { decrypt, encrypt } from "@repo/utils/crypto"
import { slugify } from "@repo/utils/string"
import type { Kysely, RawBuilder } from "kysely"
import { sql } from "kysely"
import { ENCRYPTION_KEY } from "../../../configuration.ts"

const SLUG_MAX_LENGTH = 40
const SLUG_DEFAULT = "association"

const FIELDS_ADDED = [
  "status",
  "logoUrl",
  "primaryColor",
  "commissionRate",
  "defaultVatRate",
  "overdraftLimit",
  "membershipFee",
  "hostingFee",
  "sumupAccountMerchantCode",
  "sumupAccountApiKey",
]

interface AssociationBefore {
  id: string
  name: string
  bankAccountIBAN: string | null
}

interface AssociationWithBankAccount {
  id: string
  bankAccountHolderName: string | null
  bankAccountIBANEncrypted: string
  bankAccountBIC: string | null
}

const getSlugWithSuffix = (name: string, suffix: string): string => {
  const slugStart = slugify(name, SLUG_DEFAULT)
    .slice(0, SLUG_MAX_LENGTH - suffix.length)
    .replace(/-$/u, "")
  return `${slugStart}${suffix}`
}

const getUniqueSlug = (name: string, slugsUsed: Set<string>): string => {
  let slug = getSlugWithSuffix(name, "")
  for (let number = 2; slugsUsed.has(slug); number += 1) {
    slug = getSlugWithSuffix(name, `-${number}`)
  }
  return slug
}

const getIBANMasked = (column: string): RawBuilder<unknown> => {
  const iban = sql`${sql.ref(column)} #>> '{}'`
  return sql`to_jsonb(left(${iban}, 4) || repeat('*', length(${iban}) - 7) || right(${iban}, 3))`
}

export const up = async (database: Kysely<any>): Promise<void> => {
  await database.schema.createType("AssociationStatus").asEnum(["active", "suspended"]).execute()

  await database.schema
    .alterTable("Association")
    .addColumn("slug", sql`varchar(${sql.lit(SLUG_MAX_LENGTH)})`, (column) => {
      return column.unique()
    })
    .addColumn("status", sql`"AssociationStatus"`, (column) => {
      return column.notNull().defaultTo("active")
    })
    .addColumn("logoUrl", "text")
    .addColumn("primaryColor", "varchar(7)")
    .addColumn("commissionRate", "numeric", (column) => {
      return column.notNull().defaultTo(0.045)
    })
    .addColumn("defaultVatRate", "numeric", (column) => {
      return column.notNull().defaultTo(0)
    })
    .addColumn("overdraftLimitCents", "integer", (column) => {
      return column.notNull().defaultTo(0)
    })
    .addColumn("overdraftLimitCurrency", sql`"Currency"`, (column) => {
      return column.notNull().defaultTo("EUR")
    })
    .addColumn("membershipFeeCents", "integer", (column) => {
      return column.notNull().defaultTo(0)
    })
    .addColumn("membershipFeeCurrency", sql`"Currency"`, (column) => {
      return column.notNull().defaultTo("EUR")
    })
    .addColumn("hostingFeeCents", "integer", (column) => {
      return column.notNull().defaultTo(100_00)
    })
    .addColumn("hostingFeeCurrency", sql`"Currency"`, (column) => {
      return column.notNull().defaultTo("EUR")
    })
    .addColumn("bankAccountIBANEncrypted", "text")
    .addColumn("sumupAccountMerchantCode", "varchar(100)")
    .addColumn("sumupAccountApiKeyEncrypted", "text")
    .execute()

  const associations: AssociationBefore[] = await database
    .selectFrom("Association")
    .select(["id", "name", "bankAccountIBAN"])
    .orderBy("id", "asc")
    .execute()
  const slugsUsed = new Set<string>()
  for (const { id, name, bankAccountIBAN } of associations) {
    const slug = getUniqueSlug(name, slugsUsed)
    slugsUsed.add(slug)
    await database
      .updateTable("Association")
      .set({
        slug,
        bankAccountIBANEncrypted:
          bankAccountIBAN == null ? null : encrypt(bankAccountIBAN, ENCRYPTION_KEY),
      })
      .where("id", "=", id)
      .execute()
  }

  await database.schema
    .alterTable("Association")
    .dropConstraint("Association_bankAccount_check")
    .execute()
  await database.schema
    .alterTable("Association")
    .alterColumn("slug", (column) => {
      return column.setNotNull()
    })
    .dropColumn("bankAccountIBAN")
    .execute()
  await database.schema
    .alterTable("Association")
    .addCheckConstraint(
      "Association_bankAccount_check",
      sql`"bankAccountIBANEncrypted" is not null or num_nonnulls("bankAccountHolderName", "bankAccountBIC") = 0`,
    )
    .execute()
  await database.schema
    .alterTable("Association")
    .addCheckConstraint(
      "Association_sumupAccount_check",
      sql`num_nulls("sumupAccountMerchantCode", "sumupAccountApiKeyEncrypted") in (0, 2)`,
    )
    .execute()

  await database
    .updateTable("LogData")
    .set({ oldValue: getIBANMasked("oldValue"), newValue: getIBANMasked("newValue") })
    .where("table", "=", "Association")
    .where("field", "=", "bankAccountIBAN")
    .execute()
}

export const down = async (database: Kysely<any>): Promise<void> => {
  await database
    .deleteFrom("LogData")
    .where("table", "=", "Association")
    .where("field", "in", FIELDS_ADDED)
    .execute()

  await database.schema
    .alterTable("Association")
    .dropConstraint("Association_sumupAccount_check")
    .execute()
  await database.schema
    .alterTable("Association")
    .dropConstraint("Association_bankAccount_check")
    .execute()
  await database.schema
    .alterTable("Association")
    .addColumn("bankAccountIBAN", "varchar(34)")
    .execute()

  const associations: AssociationWithBankAccount[] = await database
    .selectFrom("Association")
    .select(["id", "bankAccountHolderName", "bankAccountIBANEncrypted", "bankAccountBIC"])
    .where("bankAccountIBANEncrypted", "is not", null)
    .execute()
  for (const association of associations) {
    const { id, bankAccountHolderName, bankAccountIBANEncrypted, bankAccountBIC } = association
    const isBankAccountComplete = bankAccountHolderName != null && bankAccountBIC != null
    await database
      .updateTable("Association")
      .set(
        isBankAccountComplete
          ? { bankAccountIBAN: decrypt(bankAccountIBANEncrypted, ENCRYPTION_KEY) }
          : { bankAccountHolderName: null, bankAccountBIC: null },
      )
      .where("id", "=", id)
      .execute()
  }

  await database.schema
    .alterTable("Association")
    .addCheckConstraint(
      "Association_bankAccount_check",
      sql`num_nulls("bankAccountHolderName", "bankAccountIBAN", "bankAccountBIC") in (0, 3)`,
    )
    .execute()

  await database.schema
    .alterTable("Association")
    .dropColumn("slug")
    .dropColumn("status")
    .dropColumn("logoUrl")
    .dropColumn("primaryColor")
    .dropColumn("commissionRate")
    .dropColumn("defaultVatRate")
    .dropColumn("overdraftLimitCents")
    .dropColumn("overdraftLimitCurrency")
    .dropColumn("membershipFeeCents")
    .dropColumn("membershipFeeCurrency")
    .dropColumn("hostingFeeCents")
    .dropColumn("hostingFeeCurrency")
    .dropColumn("bankAccountIBANEncrypted")
    .dropColumn("sumupAccountMerchantCode")
    .dropColumn("sumupAccountApiKeyEncrypted")
    .execute()
  await database.schema.dropType("AssociationStatus").execute()
}
