import type { Association } from "@repo/models/Association"
import type { SelectQueryBuilder } from "kysely"
import { jsonBuildObject } from "kysely/helpers/postgres"
import { database } from "../../tools/database/database.ts"
import type { Database } from "../../tools/database/types.ts"

export const getAssociationsQuery = (): SelectQueryBuilder<
  Database,
  "Association",
  Association
> => {
  return database.selectFrom("Association").select((expression) => {
    return [
      "Association.id",
      "Association.name",
      "Association.siret",
      expression
        .case()
        .when("Association.addressStreet", "is not", null)
        .then(
          jsonBuildObject({
            street: expression.ref("Association.addressStreet").$notNull(),
            zipCode: expression.ref("Association.addressZipCode").$notNull(),
            city: expression.ref("Association.addressCity").$notNull(),
            countryISO: expression.ref("Association.addressCountryISO").$notNull(),
          }),
        )
        .end()
        .as("address"),
      expression
        .case()
        .when("Association.bankAccountIBAN", "is not", null)
        .then(
          jsonBuildObject({
            holderName: expression.ref("Association.bankAccountHolderName").$notNull(),
            iban: expression.ref("Association.bankAccountIBAN").$notNull(),
            bic: expression.ref("Association.bankAccountBIC").$notNull(),
          }),
        )
        .end()
        .as("bankAccount"),
    ]
  })
}
