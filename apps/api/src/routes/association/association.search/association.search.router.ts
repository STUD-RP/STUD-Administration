import { calculatePaginationOffset, SORT_BY_TIE_BREAKER } from "@repo/models/Entity"
import type { Expression, SqlBool } from "kysely"
import { expressionBuilder } from "kysely"
import { jsonBuildObject } from "kysely/helpers/postgres"
import { getManagedAssociationsCondition } from "../../../domain/Association/getManagedAssociationsCondition.ts"
import { authenticatedProcedure } from "../../../oRPC.ts"
import { database, searchStringExpression } from "../../../tools/database/database.ts"
import {
  getFilterCondition,
  getFiltersCondition,
  getOrderByDirection,
} from "../../../tools/database/search.ts"
import type { Database } from "../../../tools/database/types.ts"

export const associationSearchRouter = authenticatedProcedure.association.search.handler(
  async ({ input, context }) => {
    const {
      query,
      page,
      perPage,
      sortBy,
      sortDirection,
      groupBy,
      addressCountryISO,
      hasBankAccount,
    } = input.query
    const expression = expressionBuilder<Database, "Association">()

    const getHasBankAccountCondition = (): Expression<SqlBool> | null => {
      if (hasBankAccount == null) {
        return null
      }
      return expression.or(
        hasBankAccount.map((isBankAccountSet) => {
          return expression("Association.bankAccountIBAN", isBankAccountSet ? "is not" : "is", null)
        }),
      )
    }

    const filtersCondition = getFiltersCondition({
      expression,
      conditions: [
        getManagedAssociationsCondition({ expression, auth: context.auth }),
        getFilterCondition({
          expression,
          column: "Association.addressCountryISO",
          values: addressCountryISO,
        }),
        getHasBankAccountCondition(),
        query == null
          ? null
          : expression.or([
              searchStringExpression<"Association">({ query, column: "Association.name" }),
              searchStringExpression<"Association">({
                query: query.replaceAll(/\s/gu, ""),
                column: "Association.siret",
              }),
              searchStringExpression<"Association">({ query, column: "Association.addressCity" }),
            ]),
      ],
    })

    let dataQuery = database
      .selectFrom("Association")
      .select([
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
      ])
      .limit(perPage)
      .offset(calculatePaginationOffset({ page, perPage }))

    const orderByDirection = getOrderByDirection(sortDirection)
    if (groupBy != null && groupBy !== sortBy) {
      dataQuery = dataQuery.orderBy(`Association.${groupBy}`, orderByDirection)
    }
    dataQuery = dataQuery
      .orderBy(`Association.${sortBy}`, orderByDirection)
      .orderBy(`Association.${SORT_BY_TIE_BREAKER}`, "desc")

    let countQuery = database
      .selectFrom("Association")
      .select(expression.fn.countAll<number>().as("totalItems"))

    if (filtersCondition != null) {
      dataQuery = dataQuery.where(filtersCondition)
      countQuery = countQuery.where(filtersCondition)
    }

    const [items, { totalItems }] = await Promise.all([
      dataQuery.execute(),
      countQuery.executeTakeFirstOrThrow(),
    ])

    return { items, totalItems, perPage }
  },
)
