import { database } from "../database.ts"
import { seedAssociation } from "./Association.ts"
import { seedUser } from "./AuthUser.ts"
import { seedLogData } from "./LogData.ts"
import { seedPayment } from "./Payment.ts"
import { seedTicket } from "./Ticket.ts"

const SEED_STEPS = [seedAssociation, seedUser, seedLogData, seedPayment, seedTicket]

for (const seedStep of SEED_STEPS) {
  const { error } = await seedStep()
  if (error != null) {
    process.exitCode = 1
    break
  }
}

await database.destroy()
