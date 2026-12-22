import type { Association } from "@repo/models/Association"
import type { User } from "@repo/models/AuthUser"
import type { Email } from "@repo/models/Entity"
import { I18N_LOCALE_DEFAULT } from "@repo/models/I18n"
import type { Transaction } from "kysely"
import type { Database } from "../../tools/database/types.ts"
import { insertLogDataCreate } from "../LogData/insertLogDataCreate.ts"
import { insertLogDataUpdate } from "../LogData/insertLogDataUpdate.ts"

export interface SaveUserInput {
  transaction: Transaction<Database>
  user: Pick<User, "id" | "displayName" | "role"> & { email: Email | null }

  /** Every association of the user. The others are taken away. */
  associationIds: Array<Association["id"]>

  /** `null` for a change that comes from Keycloak. */
  modifiedBy: User["id"] | null
}

const getAssociationNames = async (
  input: Pick<SaveUserInput, "transaction" | "user">,
): Promise<Array<Association["name"]>> => {
  const associations = await input.transaction
    .selectFrom("UserAssociation")
    .innerJoin("Association", "Association.id", "UserAssociation.associationId")
    .select("Association.name")
    .where("UserAssociation.userId", "=", input.user.id)
    .orderBy("Association.name", "asc")
    .execute()
  return associations.map((association) => {
    return association.name
  })
}

/**
 * Creates or updates the profile of a Keycloak account, and records what changed.
 */
export const saveUser = async (input: SaveUserInput): Promise<void> => {
  const { transaction, user, associationIds, modifiedBy } = input
  const { id, displayName, email, role } = user

  if (email != null) {
    const usersWithSameEmail = await transaction
      .updateTable("User")
      .set({ email: null })
      .where("User.email", "=", email)
      .where("User.id", "!=", id)
      .returning("User.id")
      .execute()
    await insertLogDataUpdate({
      transaction,
      table: "User",
      entities: usersWithSameEmail.map((userWithSameEmail) => {
        return { entityId: userWithSameEmail.id, oldData: { email }, newData: { email: null } }
      }),
      modifiedBy,
    })
  }

  const userCreated = await transaction
    .insertInto("User")
    .values({ id, displayName, email, role, i18nLocale: I18N_LOCALE_DEFAULT })
    .onConflict((conflict) => {
      return conflict.column("id").doNothing()
    })
    .returning("User.id")
    .executeTakeFirst()
  if (userCreated != null) {
    await insertLogDataCreate({ transaction, table: "User", entityId: id, modifiedBy })
  }

  const userBefore = await transaction
    .selectFrom("User")
    .select(["User.displayName", "User.email", "User.role"])
    .where("User.id", "=", id)
    .forUpdate()
    .executeTakeFirstOrThrow()
  const associationNamesBefore = await getAssociationNames(input)

  await transaction
    .updateTable("User")
    .set({ displayName, email, role })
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

  if (userCreated == null) {
    await insertLogDataUpdate({
      transaction,
      table: "User",
      entities: [
        {
          entityId: id,
          oldData: { ...userBefore, associations: associationNamesBefore },
          newData: { displayName, email, role, associations: await getAssociationNames(input) },
        },
      ],
      modifiedBy,
    })
  }
}
