import { ORPCError } from "@orpc/server"
import { deduplicate } from "@repo/utils/array"
import { insertLogDataUpdate } from "../../../domain/LogData/insertLogDataUpdate.ts"
import { authenticatedProcedure } from "../../../oRPC.ts"
import { database } from "../../../tools/database/database.ts"
import { getAssociationNamesByUserId } from "../getAssociationNamesByUserId.ts"

export const userUpdateRoleRouter = authenticatedProcedure.user.updateRole.handler(
  async ({ input, context }) => {
    const { role } = input.body
    const authenticatedUserId = context.auth.authJWT.userId
    const userIds = deduplicate(input.body.userIds)
    if (userIds.includes(authenticatedUserId)) {
      throw new ORPCError("FORBIDDEN", {
        message: `User "${authenticatedUserId}" never updates their own role.`,
      })
    }

    await database.transaction().execute(async (transaction) => {
      const usersLocked = await transaction
        .selectFrom("User")
        .select(["User.id", "User.role"])
        .where("User.id", "in", [authenticatedUserId, ...userIds])
        .orderBy("User.id", "asc")
        .forNoKeyUpdate()
        .execute()

      const authenticatedUser = usersLocked.find((user) => {
        return user.id === authenticatedUserId
      })
      if (authenticatedUser?.role !== "superAdministrator") {
        throw new ORPCError("FORBIDDEN", {
          message: 'Only a "superAdministrator" updates the role of users.',
        })
      }

      const users = usersLocked.filter((user) => {
        return user.id !== authenticatedUserId
      })
      if (users.length !== userIds.length) {
        throw new ORPCError("NOT_FOUND", { message: "At least one user does not exist." })
      }

      const usersToUpdate = users.filter((user) => {
        return user.role !== role
      })
      if (usersToUpdate.length <= 0) {
        return
      }
      const userIdsToUpdate = usersToUpdate.map((user) => {
        return user.id
      })
      const associationNamesByUserId = await getAssociationNamesByUserId({
        transaction,
        userIds: userIdsToUpdate,
      })

      if (role === "superAdministrator") {
        await transaction
          .deleteFrom("UserAssociation")
          .where("UserAssociation.userId", "in", userIdsToUpdate)
          .executeTakeFirst()
      }
      await transaction
        .updateTable("User")
        .set({ role })
        .where("User.id", "in", userIdsToUpdate)
        .executeTakeFirst()

      await insertLogDataUpdate({
        transaction,
        table: "User",
        entities: usersToUpdate.map((user) => {
          return {
            entityId: user.id,
            oldData: {
              role: user.role,
              associations: associationNamesByUserId.get(user.id) ?? [],
            },
            newData: { role, associations: [] },
          }
        }),
        modifiedBy: authenticatedUserId,
      })
    })
  },
)
