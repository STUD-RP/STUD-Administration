import { handleJob } from "@repo/utils/function"
import Bun from "bun"
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const DATABASE_MIGRATIONS_URL = new URL("../migrations/", import.meta.url)

const getMigrationsModule = async (): Promise<string> => {
  const fileNames = await fs.promises.readdir(DATABASE_MIGRATIONS_URL)
  const migrationNames = fileNames
    .filter((fileName) => {
      return !fileName.startsWith("_")
    })
    .map((fileName) => {
      return path.parse(fileName).name
    })
    .toSorted()
  const imports = migrationNames.map((migrationName) => {
    return `import * as m${migrationName} from "./${migrationName}.ts"\n`
  })
  const entries = migrationNames.map((migrationName) => {
    return `  "${migrationName}": m${migrationName},\n`
  })
  return `import type { Migration } from "kysely/migration"
${imports.join("")}
export const MIGRATIONS: Record<string, Migration> = {
${entries.join("")}}
`
}

const { error } = await handleJob({
  name: "Database: Migrate Make",
  handler: async () => {
    const name = process.argv[2]
    if (name == null || name.length === 0) {
      throw new Error("Usage: bun run database:migrate:make -- <migration_name>")
    }
    const timestamp = Date.now()
    const filename = `${timestamp}_${name}.ts`
    const content = `import type { Kysely } from "kysely"

export const up = async (database: Kysely<any>): Promise<void> => {}

export const down = async (database: Kysely<any>): Promise<void> => {}
`
    await fs.promises.writeFile(new URL(filename, DATABASE_MIGRATIONS_URL), content, "utf-8")
    const migrationsModulePath = fileURLToPath(new URL("_migrations.ts", DATABASE_MIGRATIONS_URL))
    await fs.promises.writeFile(migrationsModulePath, await getMigrationsModule(), "utf-8")
    await Bun.$`bun fmt ${migrationsModulePath}`.quiet()
    return { additionalInformation: filename }
  },
})

if (error != null) {
  process.exitCode = 1
}
