import { userGetFilterValuesRouter } from "./user.getFilterValues/user.getFilterValues.router.ts"
import { userSearchRouter } from "./user.search/user.search.router.ts"
import { userUpdateRoleRouter } from "./user.updateRole/user.updateRole.router.ts"

export const userRouter = {
  search: userSearchRouter,
  getFilterValues: userGetFilterValuesRouter,
  updateRole: userUpdateRoleRouter,
}
