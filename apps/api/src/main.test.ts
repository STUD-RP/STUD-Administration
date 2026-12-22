import assert from "node:assert/strict"
import Bun from "bun"
import { describe, it } from "bun:test"
import { fileURLToPath } from "node:url"
import { passwordVerify } from "@repo/utils/crypto"
import { ROUTE_HEALTH } from "./routes/health/contract.ts"

const MAIN_PATH = fileURLToPath(new URL("./main.ts", import.meta.url))

const runCommand = async (input: {
  arguments: string[]
  environment?: Record<string, string>
  stdin?: string
}): Promise<{ exitCode: number; stdout: string; stderr: string }> => {
  const child = Bun.spawn([process.execPath, MAIN_PATH, ...input.arguments], {
    env: { ...process.env, ...input.environment },
    stdin: input.stdin == null ? "ignore" : new Blob([input.stdin]),
    stdout: "pipe",
    stderr: "pipe",
  })
  const [exitCode, stdout, stderr] = await Promise.all([
    child.exited,
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
  ])
  return { exitCode, stdout, stderr }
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

describe("main", () => {
  it("should exit 1 and list the commands when the command is unknown", async () => {
    // Arrange - Given
    const input = { arguments: ["unknown-command"] }

    // Act - When
    const output = await runCommand(input)

    // Assert - Then
    const expected = {
      exitCode: 1,
      commands: ["serve", "healthcheck", "migrate", "seed", "password-hash", "generate-secret"],
    }
    assert.equal(output.exitCode, expected.exitCode)
    for (const command of expected.commands) {
      assert.match(output.stderr, new RegExp(`\\b${command}\\b`, "u"))
    }
  })

  it("should exit 1 and list the commands when no command is given", async () => {
    // Arrange - Given
    const input = { arguments: [] }

    // Act - When
    const output = await runCommand(input)

    // Assert - Then
    const expected = {
      exitCode: 1,
      commands: ["serve", "healthcheck", "migrate", "seed", "password-hash", "generate-secret"],
    }
    assert.equal(output.exitCode, expected.exitCode)
    for (const command of expected.commands) {
      assert.match(output.stderr, new RegExp(`\\b${command}\\b`, "u"))
    }
  })

  it("should exit 1 on migrate and name the flag when a flag is unknown", async () => {
    // Arrange - Given
    const input = { arguments: ["migrate", "--unknown"] }

    // Act - When
    const output = await runCommand(input)

    // Assert - Then
    const expected = { exitCode: 1, flag: "--unknown" }
    assert.equal(output.exitCode, expected.exitCode)
    assert.match(output.stderr, new RegExp(expected.flag, "u"))
  })

  it("should exit 0 on migrate when the database is already migrated", async () => {
    // Arrange - Given
    const input = { arguments: ["migrate"] }

    // Act - When
    const output = await runCommand(input)

    // Assert - Then
    const expected = 0
    assert.equal(output.exitCode, expected)
  })

  it("should exit 1 on seed when a step fails because the database is already seeded", async () => {
    // Arrange - Given
    const input = { arguments: ["seed"] }
    const firstOutput = await runCommand(input)

    // Act - When
    const output = await runCommand(input)

    // Assert - Then
    const expected = { firstExitCode: 0, exitCode: 1 }
    assert.equal(firstOutput.exitCode, expected.firstExitCode)
    assert.equal(output.exitCode, expected.exitCode)
  })

  it("should exit 1 on healthcheck when nothing listens on the API port", async () => {
    // Arrange - Given
    const input = {
      arguments: ["healthcheck"],
      environment: { PORT: await getUnusedPort() },
    }

    // Act - When
    const output = await runCommand(input)

    // Assert - Then
    const expected = 1
    assert.equal(output.exitCode, expected)
  })

  it("should exit 0 on healthcheck when the API port answers the health route", async () => {
    // Arrange - Given
    const server = Bun.serve({
      port: 0,
      routes: { [ROUTE_HEALTH]: new Response("ok") },
      fetch: () => {
        return new Response("Not Found", { status: 404 })
      },
    })
    const input = { arguments: ["healthcheck"], environment: { PORT: server.url.port } }

    // Act - When
    const output = await runCommand(input)

    // Assert - Then
    await server.stop()
    const expected = 0
    assert.equal(output.exitCode, expected)
  })

  it("should exit 1 on healthcheck when the health route does not answer ok", async () => {
    // Arrange - Given
    const server = Bun.serve({
      port: 0,
      fetch: () => {
        return new Response("Service Unavailable", { status: 503 })
      },
    })
    const input = { arguments: ["healthcheck"], environment: { PORT: server.url.port } }

    // Act - When
    const output = await runCommand(input)

    // Assert - Then
    await server.stop()
    const expected = 1
    assert.equal(output.exitCode, expected)
  })

  it("should print 64 hexadecimal characters on generate-secret", async () => {
    // Arrange - Given
    const input = { arguments: ["generate-secret"] }

    // Act - When
    const output = await runCommand(input)

    // Assert - Then
    const expected = { exitCode: 0, stdout: /^[\da-f]{64}\n$/u }
    assert.equal(output.exitCode, expected.exitCode)
    assert.match(output.stdout, expected.stdout)
  })

  it("should print a hash of the password read from stdin on password-hash", async () => {
    // Arrange - Given
    const password = "correct horse battery staple"
    const input = { arguments: ["password-hash"], stdin: `${password}\n` }

    // Act - When
    const output = await runCommand(input)

    // Assert - Then
    const expected = { exitCode: 0, isPasswordVerified: true }
    assert.equal(output.exitCode, expected.exitCode)
    assert.equal(await passwordVerify(password, output.stdout.trim()), expected.isPasswordVerified)
  })
})
