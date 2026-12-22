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

interface HealthResponse {
  httpStatus: number
  body: Health
}

interface StartServerOutput {
  server: Bun.Subprocess
  getHealth: () => Promise<HealthResponse>
}

const startServer = async (
  environment: Record<string, string> = {},
): Promise<StartServerOutput> => {
  const port = await getUnusedPort()
  const server = Bun.spawn([process.execPath, MAIN_PATH, "serve"], {
    env: { ...process.env, DATABASE_NAME: databaseName, ...environment, PORT: port },
    stdin: "ignore",
    stdout: "ignore",
    stderr: "ignore",
  })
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
  await getHealth()
  return { server, getHealth }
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
    databaseName = `cnam_erp_test_worker_${crypto.randomUUIDv7()}`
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

  it("should report that it is up", async () => {
    // Arrange - Given
    const { getHealth } = await startServer()

    // Act - When
    const output = await getHealth()

    // Assert - Then
    const expected = HEALTH_UP
    assert.deepEqual(output, expected)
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
    const output = { health: await getHealth(), exitCode: await server.exited }

    // Assert - Then
    const expected = { health: HEALTH_DOWN, exitCode: 0 }
    assert.deepEqual(output, expected)
  })
})
