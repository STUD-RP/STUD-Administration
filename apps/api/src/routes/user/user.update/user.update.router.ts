import { ORPCError } from "@orpc/server"
import { insertLogDataUpdate } from "../../../domain/LogData/insertLogDataUpdate.ts"
import { authenticatedProcedure } from "../../../oRPC.ts"
import { database } from "../../../tools/database/database.ts"
import { getAssociationNamesByUserId } from "../getAssociationNamesByUserId.ts"
import { lockAssociations } from "../lockAssociations.ts"

export const userUpdateRouter = authenticatedProcedure.user.update.handler(
  async ({ input, context }) => {
    const { id } = input.params
    const { displayName, role } = input.body
    const authenticatedUserId = context.auth.authJWT.userId

    await database.transaction().execute(async (transaction) => {
      const usersLocked = await transaction
        .selectFrom("User")
        .select(["User.id", "User.displayName", "User.role"])
        .where("User.id", "in", [authenticatedUserId, id])
        .orderBy("User.id", "asc")
        .forNoKeyUpdate()
        .execute()

      const authenticatedUser = usersLocked.find((user) => {
        return user.id === authenticatedUserId
      })
      if (authenticatedUser?.role !== "superAdministrator") {
        throw new ORPCError("FORBIDDEN", {
          message: 'Only a "superAdministrator" updates users.',
        })
      }

      const user = usersLocked.find((userLocked) => {
        return userLocked.id === id
      })
      if (user == null) {
        throw new ORPCError("NOT_FOUND", { message: `User "${id}" does not exist.` })
      }
      if (user.id === authenticatedUserId && user.role !== role) {
        throw new ORPCError("FORBIDDEN", {
          message: `User "${authenticatedUserId}" never updates their own role.`,
        })
      }

      const associations = await lockAssociations({
        transaction,
        associationIds: input.body.associationIds,
      })
      const associationIds = associations.map((association) => {
        return association.id
      })
      const associationNamesByUserId = await getAssociationNamesByUserId({
        transaction,
        userIds: [id],
      })

      await transaction
        .updateTable("User")
        .set({ displayName, role })
        .where("User.id", "=", id)
        .executeTakeFirst()

      let userAssociationsDeleteQuery = transaction
        .deleteFrom("UserAssociation")
        .where("UserAssociation.userId", "=", id)
      if (associationIds.length > 0) {
        userAssociationsDeleteQuery = userAssociationsDeleteQuery.where(
          "UserAssociation.associationId",
          "not in",
          associationIds,
        )
      }
      await userAssociationsDeleteQuery.executeTakeFirst()

      if (associationIds.length > 0) {
        await transaction
          .insertInto("UserAssociation")
          .values(
            associationIds.map((associationId) => {
              return { userId: id, associationId }
            }),
          )
          .onConflict((conflict) => {
            return conflict.columns(["userId", "associationId"]).doNothing()
          })
          .executeTakeFirst()
      }

      await insertLogDataUpdate({
        transaction,
        table: "User",
        entities: [
          {
            entityId: id,
            oldData: {
              displayName: user.displayName,
              role: user.role,
              associations: associationNamesByUserId.get(id) ?? [],
            },
            newData: {
              displayName,
              role,
              associations: associations.map((association) => {
                return association.name
              }),
            },
          },
        ],
        modifiedBy: authenticatedUserId,
      })
    })
  },
)
