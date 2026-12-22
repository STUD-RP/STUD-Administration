import { userGetContract } from "./user.get/user.get.contract.ts"
import { userSearchContract } from "./user.search/user.search.contract.ts"
import { userUpdateContract } from "./user.update/user.update.contract.ts"
import { userUpdateRoleContract } from "./user.updateRole/user.updateRole.contract.ts"

export const userContract = {
  get: userGetContract,
  search: userSearchContract,
  update: userUpdateContract,
  updateRole: userUpdateRoleContract,
}
