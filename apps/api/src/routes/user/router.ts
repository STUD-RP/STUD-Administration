import { userSearchRouter } from "./user.search/user.search.router.ts"
import { userUpdateRoleRouter } from "./user.updateRole/user.updateRole.router.ts"

export const userRouter = {
  search: userSearchRouter,
  updateRole: userUpdateRoleRouter,
}
