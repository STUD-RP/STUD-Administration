import type { UserSortableField } from "@repo/models/AuthUser"
import { calculatePaginationOffset, SORT_BY_TIE_BREAKER } from "@repo/models/Entity"
import { expressionBuilder } from "kysely"
import { jsonArrayFrom, jsonBuildObject } from "kysely/helpers/postgres"
import { getUserDayRangeCondition } from "../../../domain/AuthUser/getUserDayRangeCondition.ts"
import { authenticatedProcedure } from "../../../oRPC.ts"
import { database, searchStringExpression } from "../../../tools/database/database.ts"
import type { SearchOrderBy } from "../../../tools/database/search.ts"
import {
  getFilterCondition,
  getFiltersCondition,
  getOrderByDirection,
} from "../../../tools/database/search.ts"
import type { Database } from "../../../tools/database/types.ts"
import { getVisibleUserAssociationsQuery } from "../getVisibleUserAssociationsQuery.ts"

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
    const isSuperAdministrator = context.auth.role === "superAdministrator"
    const expression = expressionBuilder<Database, "User">()

    const getOrderByField = (field: UserSortableField): SearchOrderBy<"User"> => {
      if (field === "lastConnection") {
        return "User.lastConnectionAt"
      }
      if (field === "associations") {
        return getVisibleUserAssociationsQuery({ expression, auth: context.auth }).select(
          (associationExpression) => {
            return associationExpression.fn
              .agg<string>("string_agg", [
                "Association.name",
                associationExpression.val(ASSOCIATION_NAMES_SEPARATOR),
              ])
              .orderBy("Association.name", "asc")
              .as("associationNames")
          },
        )
      }
      return `User.${field}`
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
          getVisibleUserAssociationsQuery({ expression, auth: context.auth })
            .select(["Association.id", "Association.name"])
            .orderBy("Association.name", "asc"),
        ).as("associations"),
        expression
          .case()
          .when("User.lastConnectionAt", "is not", null)
          .then(
            jsonBuildObject({
              at: expression.ref("User.lastConnectionAt").$notNull(),
              operatingSystemName: expression.ref("User.lastConnectionOperatingSystemName"),
              browserName: expression.ref("User.lastConnectionBrowserName"),
            }),
          )
          .end()
          .as("lastConnection"),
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
          : expression.exists(
              getVisibleUserAssociationsQuery({ expression, auth: context.auth }).select(
                "UserAssociation.userId",
              ),
            ),
        getFilterCondition({ expression, column: "User.role", values: role }),
        associationIds == null
          ? null
          : expression.exists(
              getVisibleUserAssociationsQuery({ expression, auth: context.auth })
                .select("UserAssociation.userId")
                .where("UserAssociation.associationId", "in", associationIds),
            ),
        await getUserDayRangeCondition({
          userId: context.auth.userId,
          expression,
          column: "User.createdAt",
          from: createdAtFrom,
          to: createdAtTo,
        }),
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
