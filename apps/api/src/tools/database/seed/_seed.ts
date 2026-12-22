import { database } from "../database.ts"
import { seedAssociation } from "./Association.ts"
import { seedUser } from "./AuthUser.ts"

const SEED_STEPS = [seedAssociation, seedUser]

for (const seedStep of SEED_STEPS) {
  const { error } = await seedStep()
  if (error != null) {
    process.exitCode = 1
    break
  }
}

await database.destroy()
