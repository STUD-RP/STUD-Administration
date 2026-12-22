import { call, ORPCError } from "@orpc/server"
import { AUTH_COOKIE_NAME } from "@repo/models/AuthUser"
import assert from "node:assert/strict"
import { describe, it } from "bun:test"
import { createAssociationTest, createAuthTest, getTestContext } from "../../_test/utils.ts"
import { apiRouter } from "../router.ts"
import {
  CALLER_STUDRP_ADMIN,
  getAssociationCaller,
  getGatewayHeaders,
  requestV1Test,
  sendV1RequestTest,
} from "./_test/utils.ts"
import { v1Contract } from "./contract.ts"

const REQUEST_ID = "b2e4c6a8-1f0d-4c55-8a7e-3c9d2e1f0a77"

describe("handleV1Request", () => {
  for (const [description, headers] of [
    ["without the secret of the gateway", { "x-gateway-secret": "" }],
    ["with a wrong secret of the gateway", { "x-gateway-secret": "wrong" }],
    ["without a caller", { "x-user-id": "" }],
  ] as const) {
    it(`should answer 401 to a request ${description}, even malformed or to an unknown route`, async () => {
      // Arrange - Given
      const requestHeaders = {
        ...getGatewayHeaders(CALLER_STUDRP_ADMIN),
        "content-type": "application/json",
        ...headers,
      }

      // Act - When
      const responses = await Promise.all([
        sendV1RequestTest({ method: "GET", path: "/v1/associations", headers: requestHeaders }),
        sendV1RequestTest({ method: "GET", path: "/v1/unknown", headers: requestHeaders }),
        sendV1RequestTest({
          method: "POST",
          path: "/v1/associations",
          headers: requestHeaders,
          body: "{",
        }),
      ])

      // Assert - Then
      const output = responses.map((response) => {
        return response.status
      })
      const expected = [401, 401, 401]
      assert.deepEqual(output, expected)
    })
  }

  it("should never accept the session of a user of the administration app", async () => {
    // Arrange - Given
    const alice = await createAuthTest({ role: "superAdministrator" })
    const [, token = ""] = alice.authorization.split(" ")

    // Act - When
    const response = await sendV1RequestTest({
      method: "GET",
      path: "/v1/associations",
      headers: {
        authorization: alice.authorization,
        cookie: `${AUTH_COOKIE_NAME}=${token}`,
      },
    })

    // Assert - Then
    const output = response.status
    const expected = 401
    assert.strictEqual(output, expected)
  })

  it("should never identify a user of the administration app by the headers of the gateway", async () => {
    // Arrange - Given
    const alice = await createAuthTest({ role: "superAdministrator" })
    const headers = getGatewayHeaders({ ...CALLER_STUDRP_ADMIN, id: alice.userId })

    // Act - When
    const output = call(
      apiRouter.association.search,
      { headers: {}, query: {} },
      { context: getTestContext(headers) },
    )

    // Assert - Then
    const expected = new ORPCError("UNAUTHORIZED")
    await assert.rejects(output, expected)
  })

  it("should answer 403 on every route, but the one of signed events, to a caller without any role in the association", async () => {
    // Arrange - Given
    await createAssociationTest("CNAMUS")
    const caller = getAssociationCaller("cnamus")
    const { receiveAdminEvent: _receiveAdminEvent, ...contractsWithCaller } = v1Contract
    const routes = Object.values(contractsWithCaller).map((contract) => {
      const { method = "", path = "" } = contract["~orpc"].route
      return { method, path: path.replace("{association}", "cnamus") }
    })

    // Act - When
    const responses = await Promise.all(
      routes.map(async (route) => {
        return await requestV1Test({ ...route, caller })
      }),
    )

    // Assert - Then
    const output = responses.map((response) => {
      return response.status
    })
    const expected = routes.map(() => {
      return 403
    })
    assert.deepEqual(output, expected)
  })

  it("should answer a problem that names the request to an unknown route", async () => {
    // Arrange - Given
    const headers = { ...getGatewayHeaders(CALLER_STUDRP_ADMIN), "x-request-id": REQUEST_ID }

    // Act - When
    const response = await sendV1RequestTest({ method: "GET", path: "/v1/unknown", headers })

    // Assert - Then
    const output = {
      status: response.status,
      contentType: response.headers.get("content-type"),
      requestId: response.headers.get("x-request-id"),
      body: await response.json(),
    }
    const expected = {
      status: 404,
      contentType: "application/problem+json",
      requestId: REQUEST_ID,
      body: {
        type: "https://docs.studrp.example/errors/not-found",
        title: "Ressource introuvable",
        status: 404,
        detail: "This route does not exist.",
        instance: "/v1/unknown",
        requestId: REQUEST_ID,
      },
    }
    assert.deepEqual(output, expected)
  })

  it("should answer 400 to a malformed JSON", async () => {
    // Arrange - Given
    const headers = {
      ...getGatewayHeaders(CALLER_STUDRP_ADMIN),
      "content-type": "application/json",
    }

    // Act - When
    const response = await sendV1RequestTest({
      method: "POST",
      path: "/v1/associations",
      headers,
      body: '{ "slug": ',
    })

    // Assert - Then
    const output = response.status
    const expected = 400
    assert.strictEqual(output, expected)
  })

  for (const [description, requestId] of [
    ["none", ""],
    ["an invalid one", "<script>"],
  ] as const) {
    it(`should identify a request that comes with ${description}`, async () => {
      // Arrange - Given
      const headers = { ...getGatewayHeaders(CALLER_STUDRP_ADMIN), "x-request-id": requestId }

      // Act - When
      const response = await sendV1RequestTest({
        method: "GET",
        path: "/v1/associations",
        headers,
      })

      // Assert - Then
      const output = response.headers.get("x-request-id") ?? ""
      const expected = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/u
      assert.match(output, expected)
    })
  }
})
