import { associationCreateContract } from "./association.create/association.create.contract.ts"
import { associationGetContract } from "./association.get/association.get.contract.ts"
import { associationSearchContract } from "./association.search/association.search.contract.ts"
import { associationUpdateContract } from "./association.update/association.update.contract.ts"

export const associationContract = {
  create: associationCreateContract,
  get: associationGetContract,
  search: associationSearchContract,
  update: associationUpdateContract,
}
