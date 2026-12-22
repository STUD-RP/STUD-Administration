import { getHasErrorCode, getIsORPCError } from "@repo/api-client"
import type { AssociationEditable } from "@repo/models/Association"
import { AssociationConflictErrorDataZodObject } from "@repo/models/Association"
import type { AssociationConflict } from "./AssociationFormUI.tsx"

export interface GetAssociationConflictInput {
  error: unknown
  association: AssociationEditable | undefined
}

export const getAssociationConflict = (
  input: GetAssociationConflictInput,
): AssociationConflict | null => {
  const { error, association } = input
  if (association == null || !getIsORPCError(error) || !getHasErrorCode(error, "CONFLICT")) {
    return null
  }
  const { data } = AssociationConflictErrorDataZodObject.safeParse(error.data)
  return data == null ? null : { fields: data.fields, association }
}
