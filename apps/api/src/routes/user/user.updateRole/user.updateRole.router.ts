import { ORPCError } from "@orpc/server"
import { deduplicate } from "@repo/utils/array"
import { authenticatedProcedure } from "../../../oRPC.ts"
import { database } from "../../../tools/database/database.ts"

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

      const userIdsToUpdate = users
        .filter((user) => {
          return user.role !== role
        })
        .map((user) => {
          return user.id
        })
      if (userIdsToUpdate.length <= 0) {
        return
      }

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
    })
  },
)
