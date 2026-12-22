import type { Association, AssociationUniqueField } from "@repo/models/Association"
import { ASSOCIATION_UNIQUE_FIELDS } from "@repo/models/Association"
import type { Transaction } from "kysely"
import type { Database } from "../../tools/database/types.ts"

export interface GetAssociationFieldsInConflictInput {
  transaction: Transaction<Database>
  association: Partial<Pick<Association, AssociationUniqueField>>
  associationIdExcluded?: Association["id"]
}

export const getAssociationFieldsInConflict = async (
  input: GetAssociationFieldsInConflictInput,
): Promise<AssociationUniqueField[]> => {
  const { transaction, association, associationIdExcluded } = input
  let associationsInConflictQuery = transaction
    .selectFrom("Association")
    .select(["Association.name", "Association.slug", "Association.siret"])
    .where((expression) => {
      return expression.or(
        ASSOCIATION_UNIQUE_FIELDS.map((field) => {
          return expression(`Association.${field}`, "=", association[field] ?? null)
        }),
      )
    })
  if (associationIdExcluded != null) {
    associationsInConflictQuery = associationsInConflictQuery.where(
      "Association.id",
      "!=",
      associationIdExcluded,
    )
  }
  const associationsInConflict = await associationsInConflictQuery.execute()

  return ASSOCIATION_UNIQUE_FIELDS.filter((field) => {
    return associationsInConflict.some((associationInConflict) => {
      return association[field] != null && associationInConflict[field] === association[field]
    })
  })
}
