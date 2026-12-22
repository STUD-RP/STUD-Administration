import assert from "node:assert/strict"
import crypto from "node:crypto"
import { fileURLToPath } from "node:url"
import type { Health } from "@repo/models/Health"
import { VERSION } from "@repo/utils/configuration"
import Bun from "bun"
import { afterEach, beforeEach, describe, it } from "bun:test"
import ky, { isHTTPError } from "ky"
import { ROUTE_HEALTH } from "./tools/health.ts"

const MAIN_PATH = fileURLToPath(new URL("./main.ts", import.meta.url))
const NEWER_MIGRATION_NAME = "9999999999999_newer_version"
const SERVER_START_ATTEMPTS_MAX = 100
const SERVER_START_POLLING_MILLISECONDS = 50

const postgresConnection = {
  adapter: "postgres",
  hostname: process.env["DATABASE_HOST"],
  port: Number(process.env["DATABASE_PORT"]),
  username: process.env["DATABASE_USER"],
  password: process.env["DATABASE_PASSWORD"],
} as const

let databaseName = ""
let servers: Bun.Subprocess[] = []

const runAdministrationStatement = async (statement: string): Promise<void> => {
  const postgres = new Bun.SQL({
    ...postgresConnection,
    database: process.env["DATABASE_ADMIN_NAME"],
  })
  await postgres.unsafe(statement)
  await postgres.close()
}

const dropDatabase = async (): Promise<void> => {
  await runAdministrationStatement(`DROP DATABASE IF EXISTS "${databaseName}" WITH (FORCE)`)
}

const recordNewerMigration = async (): Promise<void> => {
  const postgres = new Bun.SQL({ ...postgresConnection, database: databaseName })
  await postgres`
    INSERT INTO kysely_migration ("name", "timestamp")
    VALUES (${NEWER_MIGRATION_NAME}, ${new Date().toISOString()})
  `
  await postgres.close()
}

const getUnusedPort = async (): Promise<string> => {
  const server = Bun.serve({
    port: 0,
    fetch: () => {
      return new Response()
    },
  })
  const port = server.url.port
  await server.stop()
  return port
}

const runCommand = (
  command: string,
  environment: Record<string, string> = {},
): Bun.Subprocess<"ignore", "pipe", "pipe"> => {
  return Bun.spawn([process.execPath, MAIN_PATH, command], {
    env: { ...process.env, DATABASE_NAME: databaseName, ...environment },
    stdin: "ignore",
    stdout: "pipe",
    stderr: "pipe",
  })
}

interface HealthResponse {
  httpStatus: number
  body: Health
}

interface StartServerOutput {
  url: string
  server: Bun.Subprocess<"ignore", "pipe", "pipe">
  healthAtStart: HealthResponse
  getHealth: () => Promise<HealthResponse>
}

const startServer = async (
  environment: Record<string, string> = {},
): Promise<StartServerOutput> => {
  const port = await getUnusedPort()
  const server = runCommand("serve", { ...environment, PORT: port })
  servers.push(server)
  const getHealth = async (): Promise<HealthResponse> => {
    const response = await ky.get<Health>(`http://localhost:${port}${ROUTE_HEALTH}`, {
      throwHttpErrors: false,
      retry: {
        limit: SERVER_START_ATTEMPTS_MAX,
        delay: () => {
          return SERVER_START_POLLING_MILLISECONDS
        },
        shouldRetry: ({ error }) => {
          return !isHTTPError(error)
        },
      },
    })
    return { httpStatus: response.status, body: await response.json() }
  }
  return {
    url: `http://localhost:${port}`,
    server,
    healthAtStart: await getHealth(),
    getHealth,
  }
}

const getHealthOnceDraining = async (
  getHealth: StartServerOutput["getHealth"],
): Promise<HealthResponse> => {
  let health = await getHealth()
  while (health.body.status === "UP") {
    health = await getHealth()
  }
  return health
}

const stopServer = async (server: Bun.Subprocess): Promise<number> => {
  server.kill("SIGTERM")
  return await server.exited
}

const HEALTH_UP: HealthResponse = {
  httpStatus: 200,
  body: { status: "UP", service: "admin", version: VERSION },
}
const HEALTH_DOWN: HealthResponse = {
  httpStatus: 503,
  body: { status: "DOWN", service: "admin", version: VERSION },
}

describe("server", () => {
  beforeEach(async () => {
    databaseName = `admin_test_worker_${crypto.randomUUIDv7()}`
    await runAdministrationStatement(`CREATE DATABASE "${databaseName}"`)
  })

  afterEach(async () => {
    await Promise.all(
      servers.map(async (server) => {
        return await stopServer(server)
      }),
    )
    servers = []
    await dropDatabase()
  })

  it("should migrate an empty database, then report that it is up", async () => {
    // Arrange - Given
    const { healthAtStart } = await startServer()

    // Act - When
    const output = { health: healthAtStart, seedExitCode: await runCommand("seed").exited }

    // Assert - Then
    const expected = { health: HEALTH_UP, seedExitCode: 0 }
    assert.deepEqual(output, expected)
  })

  it("should start without migrating a database that a newer version migrated", async () => {
    // Arrange - Given
    const { server: newerServer } = await startServer()
    await stopServer(newerServer)
    await recordNewerMigration()

    // Act - When
    const { server, healthAtStart: output } = await startServer()

    // Assert - Then
    const expected = HEALTH_UP
    assert.deepEqual(output, expected)
    await stopServer(server)
    const logs = await new Response(server.stderr).text()
    assert.match(logs, new RegExp(`"${NEWER_MIGRATION_NAME}"`, "u"))
  })

  it("should answer a problem to another service that does not go through the gateway", async () => {
    // Arrange - Given
    const { url } = await startServer()

    // Act - When
    const response = await ky.get(`${url}/v1/associations`, { throwHttpErrors: false })

    // Assert - Then
    const output = { status: response.status, contentType: response.headers.get("content-type") }
    const expected = { status: 401, contentType: "application/problem+json" }
    assert.deepEqual(output, expected)
  })

  for (const name of [
    "ENCRYPTION_KEY",
    "GATEWAY_SECRET",
    "ADMIN_WEBHOOK_SECRET",
    "ADMIN_SERVICE_SECRET",
  ]) {
    it(`should exit 1 in production without "${name}"`, async () => {
      // Arrange - Given
      const environment = { NODE_ENV: "production", [name]: "" }

      // Act - When
      const output = await runCommand("serve", environment).exited

      // Assert - Then
      const expected = 1
      assert.strictEqual(output, expected)
    })
  }

  it("should exit 1 when it cannot migrate the database", async () => {
    // Arrange - Given
    await dropDatabase()

    // Act - When
    const output = await runCommand("serve", { PORT: await getUnusedPort() }).exited

    // Assert - Then
    const expected = 1
    assert.strictEqual(output, expected)
  })

  it("should report that it is down when the database is unreachable", async () => {
    // Arrange - Given
    const { getHealth } = await startServer()
    await dropDatabase()

    // Act - When
    const output = await getHealth()

    // Assert - Then
    const expected = HEALTH_DOWN
    assert.deepEqual(output, expected)
  })

  it("should report that it is down while it drains, then exit 0", async () => {
    // Arrange - Given
    const { server, getHealth } = await startServer({ NODE_ENV: "production" })
    server.kill("SIGTERM")

    // Act - When
    const output = {
      health: await getHealthOnceDraining(getHealth),
      exitCode: await server.exited,
    }

    // Assert - Then
    const expected = { health: HEALTH_DOWN, exitCode: 0 }
    assert.deepEqual(output, expected)
  })
})
