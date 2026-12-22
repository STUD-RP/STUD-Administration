import { getAssociationV1, getPaginationV1 } from "@repo/models/AssociationV1"
import { calculatePaginationOffset } from "@repo/models/Entity"
import { getAssociationsQuery } from "../../../domain/Association/getAssociationsQuery.ts"
import { database } from "../../../tools/database/database.ts"
import { requireAccess, v1Procedure } from "../procedures.ts"

export const listAssociationsRouter = v1Procedure
  .use(requireAccess("STUDRP_ADMIN"))
  .listAssociations.handler(async ({ input }) => {
    const { page, pageSize } = input.query

    const [associations, { totalItems }] = await Promise.all([
      getAssociationsQuery(database)
        .select("Association.createdAt")
        .orderBy("Association.slug", "asc")
        .limit(pageSize)
        .offset(calculatePaginationOffset({ page, perPage: pageSize }))
        .execute(),
      database
        .selectFrom("Association")
        .select((expression) => {
          return expression.fn.countAll<number>().as("totalItems")
        })
        .executeTakeFirstOrThrow(),
    ])

    return {
      data: associations.map((association) => {
        return getAssociationV1(association)
      }),
      pagination: getPaginationV1({ page, pageSize, totalItems }),
    }
  })
