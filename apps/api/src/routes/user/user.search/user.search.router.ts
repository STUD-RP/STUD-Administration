import type { UserSortableField } from "@repo/models/AuthUser"
import { calculatePaginationOffset, SORT_BY_TIE_BREAKER } from "@repo/models/Entity"
import type { Expression, SelectQueryBuilder, SqlBool } from "kysely"
import { expressionBuilder } from "kysely"
import { jsonArrayFrom, jsonObjectFrom } from "kysely/helpers/postgres"
import { authenticatedProcedure } from "../../../oRPC.ts"
import { database, searchStringExpression } from "../../../tools/database/database.ts"
import type { SearchOrderBy } from "../../../tools/database/search.ts"
import {
  getDayRangeCondition,
  getFilterCondition,
  getFiltersCondition,
  getOrderByDirection,
} from "../../../tools/database/search.ts"
import type { Database } from "../../../tools/database/types.ts"

const ASSOCIATION_NAMES_SEPARATOR = ","

export const userSearchRouter = authenticatedProcedure.user.search.handler(
  async ({ input, context }) => {
    const {
      query,
      page,
      perPage,
      sortBy,
      sortDirection,
      groupBy,
      role,
      associationIds,
      createdAtFrom,
      createdAtTo,
    } = input.query
    const authenticatedUserId = context.auth.authJWT.userId
    const isSuperAdministrator = context.auth.role === "superAdministrator"
    const expression = expressionBuilder<Database, "User">()

    const getVisibleUserAssociationsQuery = (): SelectQueryBuilder<
      Database,
      "User" | "UserAssociation" | "Association",
      {}
    > => {
      const userAssociationsQuery = expression
        .selectFrom("UserAssociation")
        .innerJoin("Association", "Association.id", "UserAssociation.associationId")
        .whereRef("UserAssociation.userId", "=", "User.id")
      if (isSuperAdministrator) {
        return userAssociationsQuery
      }
      return userAssociationsQuery.where(
        "UserAssociation.associationId",
        "in",
        expression
          .selectFrom("UserAssociation as AuthenticatedUserAssociation")
          .select("AuthenticatedUserAssociation.associationId")
          .where("AuthenticatedUserAssociation.userId", "=", authenticatedUserId),
      )
    }

    const getLastSessionQuery = (): SelectQueryBuilder<
      Database,
      "User" | "UserAccountSession" | "UserAccount",
      {}
    > => {
      return expression
        .selectFrom("UserAccountSession")
        .innerJoin("UserAccount", "UserAccount.id", "UserAccountSession.userAccountId")
        .whereRef("UserAccount.userId", "=", "User.id")
        .orderBy("UserAccountSession.lastUsed", "desc")
        .orderBy("UserAccountSession.id", "desc")
        .limit(1)
    }

    const getOrderByField = (field: UserSortableField): SearchOrderBy<"User"> => {
      if (field === "lastConnection") {
        return getLastSessionQuery().select("UserAccountSession.lastUsed")
      }
      if (field === "associations") {
        return getVisibleUserAssociationsQuery().select((associationExpression) => {
          return associationExpression.fn
            .agg<string>("string_agg", [
              "Association.name",
              associationExpression.val(ASSOCIATION_NAMES_SEPARATOR),
            ])
            .orderBy("Association.name", "asc")
            .as("associationNames")
        })
      }
      return `User.${field}`
    }

    const getCreatedAtCondition = async (): Promise<Expression<SqlBool> | null> => {
      if (createdAtFrom == null && createdAtTo == null) {
        return null
      }
      const authenticatedUser = await database
        .selectFrom("User")
        .select(["User.timezone"])
        .where("User.id", "=", authenticatedUserId)
        .executeTakeFirstOrThrow()
      return getDayRangeCondition({
        expression,
        column: "User.createdAt",
        from: createdAtFrom,
        to: createdAtTo,
        timezone: authenticatedUser.timezone,
      })
    }

    let dataQuery = database
      .selectFrom("User")
      .select([
        "User.id",
        "User.displayName",
        "User.email",
        "User.role",
        "User.i18nLocale",
        "User.timezone",
        "User.createdAt",
        jsonArrayFrom(
          getVisibleUserAssociationsQuery()
            .select(["Association.id", "Association.name"])
            .orderBy("Association.name", "asc"),
        ).as("associations"),
        jsonObjectFrom(
          getLastSessionQuery().select((sessionExpression) => {
            return [
              "UserAccountSession.lastUsed",
              sessionExpression
                .ref("UserAccountSession.information", "->>")
                .key("os")
                .key("name")
                .as("operatingSystemName"),
              sessionExpression
                .ref("UserAccountSession.information", "->>")
                .key("browser")
                .key("name")
                .as("browserName"),
            ]
          }),
        ).as("lastConnection"),
      ])
      .limit(perPage)
      .offset(calculatePaginationOffset({ page, perPage }))

    const orderByDirection = getOrderByDirection(sortDirection)
    if (groupBy != null && groupBy !== sortBy) {
      dataQuery = dataQuery.orderBy(getOrderByField(groupBy), orderByDirection)
    }
    dataQuery = dataQuery
      .orderBy(getOrderByField(sortBy), orderByDirection)
      .orderBy(`User.${SORT_BY_TIE_BREAKER}`, "desc")

    let countQuery = database
      .selectFrom("User")
      .select(expression.fn.countAll<number>().as("totalItems"))

    const filtersCondition = getFiltersCondition({
      expression,
      conditions: [
        isSuperAdministrator
          ? null
          : expression.exists(getVisibleUserAssociationsQuery().select("UserAssociation.userId")),
        getFilterCondition({ expression, column: "User.role", values: role }),
        associationIds == null
          ? null
          : expression.exists(
              getVisibleUserAssociationsQuery()
                .select("UserAssociation.userId")
                .where("UserAssociation.associationId", "in", associationIds),
            ),
        await getCreatedAtCondition(),
        query == null
          ? null
          : expression.or([
              searchStringExpression<"User">({ query, column: "User.displayName" }),
              searchStringExpression<"User">({ query, column: "User.email" }),
            ]),
      ],
    })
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
