import { associationCreateRouter } from "./association.create/association.create.router.ts"
import { associationGetRouter } from "./association.get/association.get.router.ts"
import { associationSearchRouter } from "./association.search/association.search.router.ts"
import { associationUpdateRouter } from "./association.update/association.update.router.ts"

export const associationRouter = {
  create: associationCreateRouter,
  get: associationGetRouter,
  search: associationSearchRouter,
  update: associationUpdateRouter,
}
