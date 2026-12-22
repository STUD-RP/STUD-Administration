import { DEFAULT_MIGRATION_TABLE } from "kysely/migration"
import { database, databaseMigrator } from "./database.ts"
import { MIGRATIONS } from "./migrations/_migrations.ts"

const getExecutedMigrationNames = async (): Promise<string[]> => {
  const tables = await database.introspection.getTables({ withInternalKyselyTables: true })
  const hasMigrationTable = tables.some((table) => {
    return table.name === DEFAULT_MIGRATION_TABLE
  })
  if (!hasMigrationTable) {
    return []
  }
  const executedMigrations = await database
    .$extendTables<{ [DEFAULT_MIGRATION_TABLE]: { name: string } }>()
    .selectFrom(DEFAULT_MIGRATION_TABLE)
    .select("name")
    .orderBy("name", "asc")
    .execute()
  return executedMigrations.map((migration) => {
    return migration.name
  })
}

/**
 * A database migrated by a newer version is left as it is, so that a rollback to this version starts.
 */
export const migrateDatabase = async (): Promise<void> => {
  const executedMigrationNames = await getExecutedMigrationNames()
  const newerMigrationNames = executedMigrationNames.filter((migrationName) => {
    return !Object.hasOwn(MIGRATIONS, migrationName)
  })
  if (newerMigrationNames.length > 0) {
    console.warn(
      `The database is not migrated, because a newer version already ran: "${newerMigrationNames.join('", "')}".`,
    )
    return
  }
  const { error, results = [] } = await databaseMigrator.migrateToLatest()
  if (error != null) {
    throw error
  }
  for (const { migrationName } of results) {
    console.log(`Database migrated: "${migrationName}".`)
  }
}
