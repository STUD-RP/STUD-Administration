import assert from "node:assert/strict"
import Bun from "bun"
import { describe, it } from "bun:test"
import { fileURLToPath } from "node:url"

const MAIN_PATH = fileURLToPath(new URL("./main.ts", import.meta.url))

const runCommand = async (input: {
  arguments: string[]
  environment?: Record<string, string>
}): Promise<{ exitCode: number; stdout: string; stderr: string }> => {
  const child = Bun.spawn([process.execPath, MAIN_PATH, ...input.arguments], {
    env: { ...process.env, ...input.environment },
    stdin: "ignore",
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

describe("main", () => {
  it("should exit 1 and list the commands when the command is unknown", async () => {
    // Arrange - Given
    const input = { arguments: ["unknown-command"] }

    // Act - When
    const output = await runCommand(input)

    // Assert - Then
    const expected = {
      exitCode: 1,
      commands: ["serve", "migrate", "seed", "generate-secret"],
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
      commands: ["serve", "migrate", "seed", "generate-secret"],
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

  it("should refuse to serve in production without its variables, and name every missing one", async () => {
    // Arrange - Given
    const input = {
      arguments: ["serve"],
      environment: {
        NODE_ENV: "production",
        WEB_URL: "https://admin.example",
        KEYCLOAK_URL: "",
        KEYCLOAK_INTERNAL_URL: "",
        GATEWAY_URL: "",
      },
    }

    // Act - When
    const output = await runCommand(input)

    // Assert - Then
    const expected = {
      exitCode: 1,
      variables:
        '"KEYCLOAK_URL", "KEYCLOAK_INTERNAL_URL", "GATEWAY_URL" must be set in production.',
    }
    assert.equal(output.exitCode, expected.exitCode)
    assert.ok(output.stderr.includes(expected.variables))
  })
})
