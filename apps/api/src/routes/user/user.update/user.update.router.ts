import { ORPCError } from "@orpc/server"
import { lockAssociations } from "../../../domain/Association/lockAssociations.ts"
import { assertSuperAdministrator } from "../../../domain/AuthUser/assertSuperAdministrator.ts"
import { getAssociationsOfUser } from "../../../domain/AuthUser/getAssociationsOfUser.ts"
import { saveUser } from "../../../domain/AuthUser/saveUser.ts"
import { authenticatedProcedure } from "../../../oRPC.ts"
import { database } from "../../../tools/database/database.ts"
import { keycloakClient } from "../../../tools/keycloakClient/index.ts"

/**
 * Saves the changes Keycloak accepted even when another one failed, so the application never shows a right Keycloak does not give.
 */
export const userUpdateRouter = authenticatedProcedure.user.update.handler(
  async ({ input, context }) => {
    const { id } = input.params
    const authenticatedUserId = context.auth.userId

    const errors = await database.transaction().execute(async (transaction) => {
      await assertSuperAdministrator({
        transaction,
        userId: authenticatedUserId,
        action: "updates users",
      })
      const associations = await lockAssociations({
        transaction,
        associationIds: input.body.associationIds,
      })

      const { role } =
        (await transaction
          .selectFrom("User")
          .select("User.role")
          .where("User.id", "=", id)
          .executeTakeFirst()) ?? {}
      if (role == null) {
        throw new ORPCError("NOT_FOUND", { message: `User "${id}" does not exist.` })
      }
      if (role === "superAdministrator") {
        throw new ORPCError("FORBIDDEN", {
          message: `User "${id}" is a "superAdministrator", who has no association.`,
        })
      }
      const user = await transaction
        .selectFrom("User")
        .select(["User.id", "User.displayName", "User.email", "User.role"])
        .where("User.id", "=", id)
        .forUpdate()
        .executeTakeFirstOrThrow()

      const associationsBefore = await getAssociationsOfUser({ transaction, userId: id })
      const associationIdsBefore = new Set(
        associationsBefore.map((association) => {
          return association.id
        }),
      )
      const associationIds = new Set(
        associations.map((association) => {
          return association.id
        }),
      )
      const associationIdsAfter = new Set(associationIdsBefore)
      const results = await Promise.allSettled([
        ...associations
          .filter((association) => {
            return !associationIdsBefore.has(association.id)
          })
          .map(async (association) => {
            await keycloakClient.current.addBoardMember({
              accountId: id,
              associationSlug: association.slug,
            })
            associationIdsAfter.add(association.id)
          }),
        ...associationsBefore
          .filter((association) => {
            return !associationIds.has(association.id)
          })
          .map(async (association) => {
            await keycloakClient.current.removeBoardMember({
              accountId: id,
              associationSlug: association.slug,
            })
            associationIdsAfter.delete(association.id)
          }),
      ])

      await saveUser({
        transaction,
        user,
        associationIds: [...associationIdsAfter],
        modifiedBy: authenticatedUserId,
      })
      return results.flatMap((result): unknown[] => {
        return result.status === "rejected" ? [result.reason] : []
      })
    })
    if (errors.length > 0) {
      throw new AggregateError(errors, `Failed to update every association of user "${id}".`)
    }
  },
)
