import { ORPCError } from "@orpc/server"
import type { Association } from "@repo/models/Association"
import type { AssociationV1 } from "@repo/models/AssociationV1"
import { getAssociationsQuery } from "../../domain/Association/getAssociationsQuery.ts"
import { database } from "../../tools/database/database.ts"

export const getAssociationBySlug = async (
  slug: string,
): Promise<Association & Pick<AssociationV1, "createdAt">> => {
  const association = await getAssociationsQuery(database)
    .select("Association.createdAt")
    .where("Association.slug", "=", slug)
    .executeTakeFirst()
  if (association == null) {
    throw new ORPCError("NOT_FOUND", { message: `Association "${slug}" does not exist.` })
  }
  return association
}
