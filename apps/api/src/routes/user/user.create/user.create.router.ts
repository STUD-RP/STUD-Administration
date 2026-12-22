import { ORPCError } from "@orpc/server"
import type { UserCreateConflictErrorData } from "@repo/models/AuthUser"
import { deduplicateBy } from "@repo/utils/array"
import { assertSuperAdministrator } from "../../../domain/AuthUser/assertSuperAdministrator.ts"
import { saveUser } from "../../../domain/AuthUser/saveUser.ts"
import { authenticatedProcedure } from "../../../oRPC.ts"
import { database } from "../../../tools/database/database.ts"
import { keycloakClient } from "../../../tools/keycloakClient/index.ts"
import { getAssociationsOfUser } from "../getAssociationsOfUser.ts"
import { lockAssociations } from "../lockAssociations.ts"

/**
 * Keycloak comes first and every step works again after a failure, so inviting the person again finishes an interrupted invitation.
 */
export const userCreateRouter = authenticatedProcedure.user.create.handler(
  async ({ input, context }) => {
    const { email, firstName, lastName, associationIds } = input.body
    const authenticatedUserId = context.auth.userId

    return await database.transaction().execute(async (transaction) => {
      await assertSuperAdministrator({
        transaction,
        userId: authenticatedUserId,
        action: "creates users",
      })
      const associations = await lockAssociations({ transaction, associationIds })

      const account =
        (await keycloakClient.current.getAccountByEmail(email)) ??
        (await keycloakClient.current.createAccount({ email, firstName, lastName }))
      if (account.isStaff) {
        throw new ORPCError("CONFLICT", {
          message: `Account "${account.id}" belongs to the team.`,
          data: { reason: "staff" } satisfies UserCreateConflictErrorData,
        })
      }

      const user = await transaction
        .selectFrom("User")
        .select("User.displayName")
        .where("User.id", "=", account.id)
        .forUpdate()
        .executeTakeFirst()
      const associationsBefore = await getAssociationsOfUser({ transaction, userId: account.id })
      const associationsAfter = deduplicateBy(
        [...associationsBefore, ...associations],
        (association) => {
          return association.id
        },
      )
      const isAlreadyAssigned = associationsAfter.length === associationsBefore.length
      if (isAlreadyAssigned && account.isEmailVerified) {
        throw new ORPCError("CONFLICT", {
          message: `User "${account.id}" already administers these associations.`,
          data: { reason: "alreadyAssigned" } satisfies UserCreateConflictErrorData,
        })
      }

      for (const association of associations) {
        await keycloakClient.current.addBoardMember({
          accountId: account.id,
          associationSlug: association.slug,
        })
      }
      await saveUser({
        transaction,
        user: {
          id: account.id,
          displayName: user?.displayName ?? `${firstName} ${lastName}`,
          email,
          role: "associationAdministrator",
        },
        associationIds: associationsAfter.map((association) => {
          return association.id
        }),
        modifiedBy: authenticatedUserId,
      })
      if (!account.isEmailVerified) {
        await keycloakClient.current.sendInvitation(account.id)
      }
      return { id: account.id }
    })
  },
)
