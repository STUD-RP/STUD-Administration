import { ORPCError } from "@orpc/server"
import type { User, UserCreate, UserCreateConflictErrorData } from "@repo/models/AuthUser"
import { deduplicateBy } from "@repo/utils/array"
import type { Transaction } from "kysely"
import type { Database } from "../../tools/database/types.ts"
import type { KeycloakAccount } from "../../tools/keycloakClient/index.ts"
import { keycloakClient } from "../../tools/keycloakClient/index.ts"
import { lockAssociations } from "../Association/lockAssociations.ts"
import { getAssociationsOfUser } from "./getAssociationsOfUser.ts"
import { saveUser } from "./saveUser.ts"

export interface InviteUserInput {
  transaction: Transaction<Database>
  user: UserCreate

  /** What happens to a person who already administers the associations, but never accepted their invitation. */
  invitationPending: "send again" | "conflict"
  modifiedBy: User["id"] | null
}

/**
 * Keycloak comes first and every step works again after a failure, so inviting the person again finishes an interrupted invitation.
 */
export const inviteUser = async (input: InviteUserInput): Promise<KeycloakAccount> => {
  const { transaction, user, invitationPending, modifiedBy } = input
  const { email, firstName, lastName, associationIds } = user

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

  await transaction
    .selectFrom("User")
    .select("User.id")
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
  const isInvitedAgain = !account.isEmailVerified && invitationPending === "send again"
  if (isAlreadyAssigned && !isInvitedAgain) {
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
      displayName: account.displayName,
      email,
      role: "associationAdministrator",
    },
    associationIds: associationsAfter.map((association) => {
      return association.id
    }),
    modifiedBy,
  })
  if (!account.isEmailVerified) {
    await keycloakClient.current.sendInvitation(account.id)
  }
  return account
}
