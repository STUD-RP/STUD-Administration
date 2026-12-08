import { database } from "../database.ts"
import { seedAssociation } from "./Association.ts"
import { seedUser } from "./AuthUser.ts"

await seedAssociation()
await seedUser()

await database.destroy()
