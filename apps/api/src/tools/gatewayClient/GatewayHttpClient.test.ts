import type { EventPublished } from "@repo/models/Event"
import assert from "node:assert/strict"
import Bun from "bun"
import { afterEach, beforeEach, describe, it } from "bun:test"
import { getKeycloakTest } from "../../_test/utils.ts"
import { GatewayHttpClient } from "./GatewayHttpClient.ts"

const EVENT: EventPublished = {
  id: "0b6c2f0e-6a4b-4a43-9d3c-2a6f8f0c1d11",
  type: "association.updated",
  version: 1,
  source: "admin",
  association: "cnamus",
  occurredAt: "2026-11-10T10:42:00.000Z",
  data: {
    slug: "cnamus",
    displayName: "CNAMUS",
    status: "ACTIVE",
    commissionRate: 0.045,
    defaultVatRate: 0.2,
    overdraftLimitCents: 0,
    membershipFeeCents: 11_00,
  },
}

interface RequestReceived {
  path: string
  authorization: string | null
  event: unknown
}

let requests: RequestReceived[] = []
let status = 202
let server: Bun.Server<undefined>
let client: GatewayHttpClient

const getAuthorizations = (): Array<RequestReceived["authorization"]> => {
  return requests.map((request) => {
    return request.authorization
  })
}

describe("GatewayHttpClient", () => {
  beforeEach(() => {
    requests = []
    status = 202
    server = Bun.serve({
      port: 0,
      fetch: async (request) => {
        requests.push({
          path: new URL(request.url).pathname,
          authorization: request.headers.get("authorization"),
          event: await request.json(),
        })
        return Response.json({ eventId: EVENT.id }, { status })
      },
    })
    client = new GatewayHttpClient({ gatewayURL: server.url.origin })
  })

  afterEach(async () => {
    await server.stop(true)
  })

  it("should publish an event in the name of this service", async () => {
    // Arrange - Given
    const input = EVENT

    // Act - When
    await client.publishEvent(input)

    // Assert - Then
    const output = requests
    const expected = [
      {
        path: "/api/events",
        authorization: `Bearer ${getKeycloakTest().serviceToken}`,
        event: input,
      },
    ]
    assert.deepEqual(output, expected)
  })

  it("should accept that the gateway already has the event", async () => {
    // Arrange - Given
    status = 200

    // Act - When
    const output = client.publishEvent(EVENT)

    // Assert - Then
    await assert.doesNotReject(output)
  })

  it("should publish again with another token after the gateway refused the first one", async () => {
    // Arrange - Given
    status = 401
    await assert.rejects(client.publishEvent(EVENT))
    status = 202

    // Act - When
    await client.publishEvent(EVENT)

    // Assert - Then
    const output = new Set(getAuthorizations())
    const expected = 2
    assert.strictEqual(output.size, expected)
  })

  it("should publish again with the same token after an outage of the gateway", async () => {
    // Arrange - Given
    status = 503
    await assert.rejects(client.publishEvent(EVENT))
    status = 202

    // Act - When
    await client.publishEvent(EVENT)

    // Assert - Then
    const output = new Set(getAuthorizations())
    const expected = 1
    assert.strictEqual(output.size, expected)
  })

  it("should publish nothing without a token", async () => {
    // Arrange - Given
    getKeycloakTest().isReachable = false

    // Act - When
    const publication = client.publishEvent(EVENT)

    // Assert - Then
    await assert.rejects(publication)
    const output = requests
    const expected: typeof output = []
    assert.deepEqual(output, expected)
  })
})
