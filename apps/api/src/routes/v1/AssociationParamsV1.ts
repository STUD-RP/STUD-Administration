import { AssociationV1ZodObject } from "@repo/models/AssociationV1"
import * as z from "zod"

export const AssociationParamsV1ZodObject = z.object({
  association: AssociationV1ZodObject.shape.slug,
})
