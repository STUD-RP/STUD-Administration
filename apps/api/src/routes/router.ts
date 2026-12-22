import { associationRouter } from "./association/router.ts"
import { authRouter } from "./auth/router.ts"
import { logDataRouter } from "./logData/router.ts"
import { ticketRouter } from "./ticket/router.ts"
import { userRouter } from "./user/router.ts"

export const apiRouter = {
  association: associationRouter,
  auth: authRouter,
  logData: logDataRouter,
  ticket: ticketRouter,
  user: userRouter,
}
