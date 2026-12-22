import { VERSION } from "@repo/utils/configuration"

export type HealthStatus = "UP" | "DOWN"

export interface Health {
  status: HealthStatus
  service: string
  version: string
}

const HEALTH_HTTP_STATUS = {
  UP: 200,
  DOWN: 503,
} as const satisfies Record<HealthStatus, number>

/**
 * @see https://github.com/STUD-RP/api-gateway/blob/main/contracts/common/schemas.yaml
 */
export const getHealthResponse = (status: HealthStatus): Response => {
  const health: Health = { status, service: "admin", version: VERSION }
  return Response.json(health, { status: HEALTH_HTTP_STATUS[status] })
}
