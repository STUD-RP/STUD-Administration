import type { Association } from "@repo/models/Association"
import type { UserLastConnection } from "@repo/models/AuthUser"
import type { Transaction } from "kysely"
import type { Database } from "../../tools/database/types.ts"
import type { KeycloakIdentity } from "../../tools/keycloakClient/index.ts"
import { saveUser } from "./saveUser.ts"

export interface SyncUserInput {
  transaction: Transaction<Database>
  identity: KeycloakIdentity
  connection: UserLastConnection
}

/**
 * Copies who the person is and what they manage from Keycloak. Returns whether they may use the application.
 *
 * Someone who manages nothing is never created, and loses the rights and the sessions they had.
 */
export const syncUser = async (input: SyncUserInput): Promise<boolean> => {
  const { transaction, identity, connection } = input
  const { userId, displayName, email, isStaff, boardAssociationSlugs } = identity

  let associations: Array<Pick<Association, "id">> = []
  if (!isStaff && boardAssociationSlugs.length > 0) {
    associations = await transaction
      .selectFrom("Association")
      .select("Association.id")
      .where("Association.slug", "in", boardAssociationSlugs)
      .forKeyShare()
      .execute()
  }

  const isAllowed = isStaff || associations.length > 0
  if (!isAllowed) {
    await transaction
      .deleteFrom("UserSession")
      .where("UserSession.userId", "=", userId)
      .executeTakeFirst()
    const user = await transaction
      .selectFrom("User")
      .select("User.id")
      .where("User.id", "=", userId)
      .executeTakeFirst()
    if (user == null) {
      return false
    }
  }

  await saveUser({
    transaction,
    user: {
      id: userId,
      displayName,
      email,
      role: isStaff ? "superAdministrator" : "associationAdministrator",
    },
    associationIds: associations.map((association) => {
      return association.id
    }),
    modifiedBy: null,
  })
  if (isAllowed) {
    await transaction
      .updateTable("User")
      .set({
        lastConnectionAt: connection.at,
        lastConnectionOperatingSystemName: connection.operatingSystemName,
        lastConnectionBrowserName: connection.browserName,
      })
      .where("User.id", "=", userId)
      .executeTakeFirst()
  }
  return isAllowed
}
