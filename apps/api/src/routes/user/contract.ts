import { userGetFilterValuesContract } from "./user.getFilterValues/user.getFilterValues.contract.ts"
import { userSearchContract } from "./user.search/user.search.contract.ts"
import { userUpdateRoleContract } from "./user.updateRole/user.updateRole.contract.ts"

export const userContract = {
  search: userSearchContract,
  getFilterValues: userGetFilterValuesContract,
  updateRole: userUpdateRoleContract,
}
