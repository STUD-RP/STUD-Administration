import { associationContract } from "./association/contract.ts"
import { authContract } from "./auth/contract.ts"
import { healthContract } from "./health/contract.ts"
import { logDataContract } from "./logData/contract.ts"
import { userContract } from "./user/contract.ts"

export const apiContract = {
  association: associationContract,
  auth: authContract,
  health: healthContract,
  logData: logDataContract,
  user: userContract,
}
