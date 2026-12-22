import type { Association } from "@repo/models/Association"
import type { Expression, SqlBool } from "kysely"
import { expressionBuilder } from "kysely"
import type { Database } from "../../tools/database/types.ts"

export const getAssociationSlugCondition = (slug: Association["slug"]): Expression<SqlBool> => {
  return expressionBuilder<Database, "Association">()("Association.slug", "=", slug)
}
