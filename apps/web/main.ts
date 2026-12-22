import ky from "ky"
import process from "node:process"

const NITRO_SERVER_PATH = "./.output/server/index.mjs"

if (process.argv[2] === "healthcheck") {
  try {
    await ky.get(`http://localhost:${process.env["PORT"]}/server/health`, { retry: 0 })
  } catch {
    process.exitCode = 1
  }
} else {
  await import(NITRO_SERVER_PATH)
}
