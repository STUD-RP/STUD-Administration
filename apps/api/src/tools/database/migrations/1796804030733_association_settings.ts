import type { Kysely, RawBuilder } from "kysely"
import { sql } from "kysely"

const COUNTRIES_ISO = [
  "AD",
  "AE",
  "AF",
  "AG",
  "AI",
  "AL",
  "AM",
  "AO",
  "AQ",
  "AR",
  "AS",
  "AT",
  "AU",
  "AW",
  "AX",
  "AZ",
  "BA",
  "BB",
  "BD",
  "BE",
  "BF",
  "BG",
  "BH",
  "BI",
  "BJ",
  "BL",
  "BM",
  "BN",
  "BO",
  "BQ",
  "BR",
  "BS",
  "BT",
  "BV",
  "BW",
  "BY",
  "BZ",
  "CA",
  "CC",
  "CD",
  "CF",
  "CG",
  "CH",
  "CI",
  "CK",
  "CL",
  "CM",
  "CN",
  "CO",
  "CR",
  "CU",
  "CV",
  "CW",
  "CX",
  "CY",
  "CZ",
  "DE",
  "DJ",
  "DK",
  "DM",
  "DO",
  "DZ",
  "EC",
  "EE",
  "EG",
  "EH",
  "ER",
  "ES",
  "ET",
  "FI",
  "FJ",
  "FK",
  "FM",
  "FO",
  "FR",
  "GA",
  "GB",
  "GD",
  "GE",
  "GF",
  "GG",
  "GH",
  "GI",
  "GL",
  "GM",
  "GN",
  "GP",
  "GQ",
  "GR",
  "GS",
  "GT",
  "GU",
  "GW",
  "GY",
  "HK",
  "HM",
  "HN",
  "HR",
  "HT",
  "HU",
  "ID",
  "IE",
  "IL",
  "IM",
  "IN",
  "IO",
  "IQ",
  "IR",
  "IS",
  "IT",
  "JE",
  "JM",
  "JO",
  "JP",
  "KE",
  "KG",
  "KH",
  "KI",
  "KM",
  "KN",
  "KP",
  "KR",
  "KW",
  "KY",
  "KZ",
  "LA",
  "LB",
  "LC",
  "LI",
  "LK",
  "LR",
  "LS",
  "LT",
  "LU",
  "LV",
  "LY",
  "MA",
  "MC",
  "MD",
  "ME",
  "MF",
  "MG",
  "MH",
  "MK",
  "ML",
  "MM",
  "MN",
  "MO",
  "MP",
  "MQ",
  "MR",
  "MS",
  "MT",
  "MU",
  "MV",
  "MW",
  "MX",
  "MY",
  "MZ",
  "NA",
  "NC",
  "NE",
  "NF",
  "NG",
  "NI",
  "NL",
  "NO",
  "NP",
  "NR",
  "NU",
  "NZ",
  "OM",
  "PA",
  "PE",
  "PF",
  "PG",
  "PH",
  "PK",
  "PL",
  "PM",
  "PN",
  "PR",
  "PS",
  "PT",
  "PW",
  "PY",
  "QA",
  "RE",
  "RO",
  "RS",
  "RU",
  "RW",
  "SA",
  "SB",
  "SC",
  "SD",
  "SE",
  "SG",
  "SH",
  "SI",
  "SJ",
  "SK",
  "SL",
  "SM",
  "SN",
  "SO",
  "SR",
  "SS",
  "ST",
  "SV",
  "SX",
  "SY",
  "SZ",
  "TC",
  "TD",
  "TF",
  "TG",
  "TH",
  "TJ",
  "TK",
  "TL",
  "TM",
  "TN",
  "TO",
  "TR",
  "TT",
  "TV",
  "TW",
  "TZ",
  "UA",
  "UG",
  "UM",
  "US",
  "UY",
  "UZ",
  "VA",
  "VC",
  "VE",
  "VG",
  "VI",
  "VN",
  "VU",
  "WF",
  "WS",
  "YE",
  "YT",
  "ZA",
  "ZM",
  "ZW",
] as const

const ADDRESS_COLUMNS = [
  "addressStreet",
  "addressZipCode",
  "addressCity",
  "addressCountryISO",
] as const
const BANK_ACCOUNT_COLUMNS = ["bankAccountHolderName", "bankAccountIBAN", "bankAccountBIC"] as const

const getAllOrNoneSetCondition = (columns: readonly string[]): RawBuilder<boolean> => {
  return sql<boolean>`num_nulls(${sql.join(
    columns.map((column) => {
      return sql.ref(column)
    }),
  )}) in (0, ${sql.lit(columns.length)})`
}

export const up = async (database: Kysely<any>): Promise<void> => {
  await database.schema.createType("CountryISO").asEnum(COUNTRIES_ISO).execute()

  await database.schema
    .alterTable("Association")
    .addColumn("siret", "varchar(14)", (column) => {
      return column.unique()
    })
    .addColumn("addressStreet", "varchar(255)")
    .addColumn("addressZipCode", "varchar(20)")
    .addColumn("addressCity", "varchar(100)")
    .addColumn("addressCountryISO", sql`"CountryISO"`)
    .addColumn("bankAccountHolderName", "varchar(100)")
    .addColumn("bankAccountIBAN", "varchar(34)")
    .addColumn("bankAccountBIC", "varchar(11)")
    .execute()

  await database.schema
    .alterTable("Association")
    .addCheckConstraint("Association_address_check", getAllOrNoneSetCondition(ADDRESS_COLUMNS))
    .execute()
  await database.schema
    .alterTable("Association")
    .addCheckConstraint(
      "Association_bankAccount_check",
      getAllOrNoneSetCondition(BANK_ACCOUNT_COLUMNS),
    )
    .execute()
}

export const down = async (database: Kysely<any>): Promise<void> => {
  await database.schema
    .alterTable("Association")
    .dropConstraint("Association_bankAccount_check")
    .execute()
  await database.schema
    .alterTable("Association")
    .dropConstraint("Association_address_check")
    .execute()
  await database.schema
    .alterTable("Association")
    .dropColumn("siret")
    .dropColumn("addressStreet")
    .dropColumn("addressZipCode")
    .dropColumn("addressCity")
    .dropColumn("addressCountryISO")
    .dropColumn("bankAccountHolderName")
    .dropColumn("bankAccountIBAN")
    .dropColumn("bankAccountBIC")
    .execute()
  await database.schema.dropType("CountryISO").ifExists().execute()
}
