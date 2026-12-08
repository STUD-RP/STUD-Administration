import { userSearchContract } from "./user.search/user.search.contract.ts"
import { userUpdateRoleContract } from "./user.updateRole/user.updateRole.contract.ts"

export const userContract = {
  search: userSearchContract,
  updateRole: userUpdateRoleContract,
}
