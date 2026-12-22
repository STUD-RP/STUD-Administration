import { userCreateContract } from "./user.create/user.create.contract.ts"
import { userGetContract } from "./user.get/user.get.contract.ts"
import { userGetFilterValuesContract } from "./user.getFilterValues/user.getFilterValues.contract.ts"
import { userSearchContract } from "./user.search/user.search.contract.ts"
import { userUpdateContract } from "./user.update/user.update.contract.ts"
import { userUpdateRoleContract } from "./user.updateRole/user.updateRole.contract.ts"

export const userContract = {
  get: userGetContract,
  search: userSearchContract,
  getFilterValues: userGetFilterValuesContract,
  create: userCreateContract,
  update: userUpdateContract,
  updateRole: userUpdateRoleContract,
}
