import process from "node:process"
import { parseArgs } from "node:util"

const COMMANDS = new Map<string, (commandArguments: string[]) => Promise<void>>([
  [
    "serve",
    async () => {
      await import("./server.ts")
    },
  ],
  [
    "healthcheck",
    async () => {
      await import("./commands/healthcheck.ts")
    },
  ],
  [
    "migrate",
    async (commandArguments) => {
      const { values } = parseArgs({
        args: commandArguments,
        options: { down: { type: "boolean", default: false } },
        strict: true,
      })
      if (values.down) {
        await import("./tools/database/commands/migrateDown.ts")
      } else {
        await import("./tools/database/commands/migrateToLatest.ts")
      }
    },
  ],
  [
    "seed",
    async () => {
      await import("./tools/database/seed/_seed.ts")
    },
  ],
  [
    "password-hash",
    async () => {
      await import("./commands/passwordHash.ts")
    },
  ],
  [
    "generate-secret",
    async () => {
      await import("./commands/generateSecret.ts")
    },
  ],
])

const [command = "", ...commandArguments] = process.argv.slice(2)
const runCommand = COMMANDS.get(command)
if (runCommand == null) {
  console.error(`Usage: cnam-erp-api <${[...COMMANDS.keys()].join(" | ")}>`)
  process.exitCode = 1
} else {
  await runCommand(commandArguments)
}
