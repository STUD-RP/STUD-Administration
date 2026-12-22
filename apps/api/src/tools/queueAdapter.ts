import { kysely } from "@boringnode/queue/drivers/kysely_adapter"
import type { AdapterFactory } from "@boringnode/queue/types"
import type { Kysely } from "kysely"
import { DATABASE_DIALECT } from "./database/configuration.ts"
import type { Database } from "./database/types.ts"

/**
 * A job dispatched with the adapter of a transaction is saved, and runs, only if that transaction commits.
 */
export const queueAdapter = (connection: Kysely<Database>): AdapterFactory => {
  return kysely(connection, { dialect: DATABASE_DIALECT })
}
