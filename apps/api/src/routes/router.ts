import { associationRouter } from "./association/router.ts"
import { authRouter } from "./auth/router.ts"
import { healthRouter } from "./health/router.ts"
import { logDataRouter } from "./logData/router.ts"
import { userRouter } from "./user/router.ts"

export const apiRouter = {
  association: associationRouter,
  auth: authRouter,
  health: healthRouter,
  logData: logDataRouter,
  user: userRouter,
}
