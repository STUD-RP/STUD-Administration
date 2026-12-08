import * as z from "zod"
import { EntityZod } from "./Entity.ts"

export const ASSOCIATION_NAME_MIN_LENGTH = 2
export const ASSOCIATION_NAME_MAX_LENGTH = 100

export const AssociationZod = {
  id: EntityZod.id,
  name: z.coerce
    .string<string>()
    .trim()
    .min(ASSOCIATION_NAME_MIN_LENGTH)
    .max(ASSOCIATION_NAME_MAX_LENGTH),
}
export const AssociationZodObject = z.object(AssociationZod)
export type Association = z.infer<typeof AssociationZodObject>

export const AssociationSearchOutputZodObject = z.object({
  items: z.array(AssociationZodObject),
})
export type AssociationSearchOutput = z.infer<typeof AssociationSearchOutputZodObject>
