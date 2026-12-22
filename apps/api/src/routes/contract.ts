import { associationContract } from "./association/contract.ts"
import { authContract } from "./auth/contract.ts"
import { logDataContract } from "./logData/contract.ts"
import { ticketContract } from "./ticket/contract.ts"
import { userContract } from "./user/contract.ts"

export const apiContract = {
  association: associationContract,
  auth: authContract,
  logData: logDataContract,
  ticket: ticketContract,
  user: userContract,
}
