import { getIsEmptyValue } from "@repo/utils/object"
import * as z from "zod"

export const getIsGroupEmpty = (group: object): boolean => {
  return Object.values(group).every((value) => {
    return getIsEmptyValue(value)
  })
}

export const getNullWhenEmptyZod = <Schema extends z.ZodType>(
  schema: Schema,
): z.ZodPreprocess<z.ZodNullable<Schema>> => {
  return z.preprocess((value) => {
    const isEmpty =
      typeof value === "object" && value != null ? getIsGroupEmpty(value) : getIsEmptyValue(value)
    return isEmpty ? null : value
  }, schema.nullable())
}
