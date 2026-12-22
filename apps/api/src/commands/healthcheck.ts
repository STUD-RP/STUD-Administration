import ky from "ky"
import { PORT } from "../configuration.ts"
import { ROUTE_HEALTH } from "../tools/health.ts"

try {
  await ky.get(`http://localhost:${PORT}${ROUTE_HEALTH}`, { retry: 0 })
} catch {
  process.exitCode = 1
}
