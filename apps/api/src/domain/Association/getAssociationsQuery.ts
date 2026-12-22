import type { Association } from "@repo/models/Association"
import type { Kysely, SelectQueryBuilder } from "kysely"
import { jsonBuildObject } from "kysely/helpers/postgres"
import type { Database } from "../../tools/database/types.ts"

export const getAssociationsQuery = (
  database: Kysely<Database>,
): SelectQueryBuilder<Database, "Association", Association> => {
  return database.selectFrom("Association").select((expression) => {
    return [
      "Association.id",
      "Association.slug",
      "Association.status",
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
      "Association.logoUrl",
      "Association.primaryColor",
      expression
        .cast<number>("Association.commissionRate", "double precision")
        .as("commissionRate"),
      expression
        .cast<number>("Association.defaultVatRate", "double precision")
        .as("defaultVatRate"),
      jsonBuildObject({
        cents: expression.ref("Association.overdraftLimitCents"),
        currency: expression.ref("Association.overdraftLimitCurrency"),
      }).as("overdraftLimit"),
      jsonBuildObject({
        cents: expression.ref("Association.membershipFeeCents"),
        currency: expression.ref("Association.membershipFeeCurrency"),
      }).as("membershipFee"),
      jsonBuildObject({
        cents: expression.ref("Association.hostingFeeCents"),
        currency: expression.ref("Association.hostingFeeCurrency"),
      }).as("hostingFee"),
    ]
  })
}
