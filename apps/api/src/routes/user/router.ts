import { userGetRouter } from "./user.get/user.get.router.ts"
import { userSearchRouter } from "./user.search/user.search.router.ts"
import { userUpdateRouter } from "./user.update/user.update.router.ts"
import { userUpdateRoleRouter } from "./user.updateRole/user.updateRole.router.ts"

export const userRouter = {
  get: userGetRouter,
  search: userSearchRouter,
  update: userUpdateRouter,
  updateRole: userUpdateRoleRouter,
}
