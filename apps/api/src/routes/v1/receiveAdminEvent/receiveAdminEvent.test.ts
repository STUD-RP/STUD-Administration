import { EventReceivedZod } from "@repo/models/Event"
import crypto from "node:crypto"
import assert from "node:assert/strict"
import { afterEach, describe, it } from "bun:test"
import { runQueuedJobsTest } from "../../../_test/utils.ts"
import type { HandleEventInput } from "../../../domain/Event/eventHandlers.ts"
import { EVENT_HANDLERS } from "../../../domain/Event/eventHandlers.ts"
import { HandleEventJob } from "../../../jobs/HandleEventJob.ts"
import {
  CALLER_STUDRP_ADMIN,
  deliverEventTest,
  EVENT_SALE_RECORDED,
  getEventSignature,
  getGatewayHeaders,
  sendV1RequestTest,
} from "../_test/utils.ts"

const ROUTE = { method: "POST", path: "/v1/webhooks/events" } as const
const RECEIVED = { status: 200, body: { received: true, duplicate: false } } as const
const DUPLICATE = { status: 200, body: { received: true, duplicate: true } } as const

const { [EVENT_SALE_RECORDED.type]: SALE_RECORDED_HANDLER } = EVENT_HANDLERS

describe("receiveAdminEvent", () => {
  afterEach(() => {
    EVENT_HANDLERS[EVENT_SALE_RECORDED.type] = SALE_RECORDED_HANDLER
  })

  for (const type of EventReceivedZod.type.options) {
    it(`should receive an event "${type}"`, async () => {
      // Arrange - Given
      const input = { ...EVENT_SALE_RECORDED, type, source: "stud", correlationId: null }

      // Act - When
      const output = await deliverEventTest(input)

      // Assert - Then
      const expected = RECEIVED
      assert.deepEqual(output, expected)
      await runQueuedJobsTest()
    })
  }

  it("should recognise an event delivered again, whatever the case of its id, before and after it is handled", async () => {
    // Arrange - Given
    const input = { ...EVENT_SALE_RECORDED, id: EVENT_SALE_RECORDED.id.toUpperCase() }
    await deliverEventTest(EVENT_SALE_RECORDED)

    // Act - When
    const outputBefore = await deliverEventTest(input)
    await runQueuedJobsTest()
    const outputAfter = await deliverEventTest(input)

    // Assert - Then
    const expected = [DUPLICATE, DUPLICATE]
    assert.deepEqual([outputBefore, outputAfter], expected)
  })

  it("should receive once an event delivered several times at the same instant", async () => {
    // Arrange - Given
    const deliveriesCount = 5

    // Act - When
    const outputs = await Promise.all(
      Array.from({ length: deliveriesCount }, async () => {
        return await deliverEventTest(EVENT_SALE_RECORDED)
      }),
    )

    // Assert - Then
    const output = outputs.filter(({ body }) => {
      return !(body as { duplicate: boolean }).duplicate
    })
    const expected = [RECEIVED]
    assert.deepEqual(output, expected)
  })

  it("should handle an event once, even when its job runs again", async () => {
    // Arrange - Given
    const output: Array<HandleEventInput["event"]> = []
    EVENT_HANDLERS[EVENT_SALE_RECORDED.type] = async ({ event }) => {
      output.push(event)
    }

    // Act - When
    await deliverEventTest(EVENT_SALE_RECORDED)
    await HandleEventJob.dispatch(EVENT_SALE_RECORDED)
    await runQueuedJobsTest()

    // Assert - Then
    const expected = [EVENT_SALE_RECORDED]
    assert.deepEqual(output, expected)
  })

  it("should receive again an event that could not be handled", async () => {
    // Arrange - Given
    const error = new Error("The sale is not valid.")
    EVENT_HANDLERS[EVENT_SALE_RECORDED.type] = async () => {
      throw error
    }
    await deliverEventTest(EVENT_SALE_RECORDED)
    const job = new HandleEventJob()
    job.$hydrate(EVENT_SALE_RECORDED, {
      jobId: crypto.randomUUIDv7(),
      name: HandleEventJob.options.name,
      attempt: 1,
      queue: "default",
      priority: 0,
      acquiredAt: new Date(),
      stalledCount: 0,
    })
    await assert.rejects(job.execute(), error)

    // Act - When
    await job.failed(error)

    // Assert - Then
    const output = await deliverEventTest(EVENT_SALE_RECORDED)
    const expected = RECEIVED
    assert.deepEqual(output, expected)
  })

  for (const [description, signature] of [
    ["no signature", ""],
    ["the signature of another body", getEventSignature("{}")],
    ["a signature without its prefix", getEventSignature("{").replace("sha256=", "")],
  ] as const) {
    it(`should answer 401 to an event with ${description}, before reading it`, async () => {
      // Arrange - Given
      const input = {
        ...ROUTE,
        headers: {
          ...getGatewayHeaders(CALLER_STUDRP_ADMIN),
          "content-type": "application/json",
          "x-studrp-signature": signature,
        },
        body: "{",
      }

      // Act - When
      const response = await sendV1RequestTest(input)

      // Assert - Then
      const { type, status } = (await response.json()) as { type: string; status: number }
      const output = { type, status }
      const expected = {
        type: "https://docs.studrp.example/errors/invalid-signature",
        status: 401,
      }
      assert.deepEqual(output, expected)
    })
  }

  for (const path of [
    "/v1/webhooks/events/",
    "/v1/webhooks//events",
    "/v1/webhooks/%65vents",
  ] as const) {
    it(`should receive no event without a signature through "${path}"`, async () => {
      // Arrange - Given
      const input = {
        ...ROUTE,
        path,
        headers: {
          ...getGatewayHeaders(CALLER_STUDRP_ADMIN),
          "content-type": "application/json",
        },
        body: JSON.stringify(EVENT_SALE_RECORDED),
      }

      // Act - When
      const { ok: output } = await sendV1RequestTest(input)

      // Assert - Then
      const expected = false
      assert.strictEqual(output, expected)
    })
  }

  for (const [description, event] of [
    [
      "a type this service does not subscribe to",
      { ...EVENT_SALE_RECORDED, type: "payment.failed" },
    ],
    ["an invalid id", { ...EVENT_SALE_RECORDED, id: "1" }],
    ["no data", { ...EVENT_SALE_RECORDED, data: null }],
    ["an invalid date", { ...EVENT_SALE_RECORDED, occurredAt: "2026-11-10" }],
  ] as const) {
    it(`should answer 422 to a signed event with ${description}`, async () => {
      // Arrange - Given
      const input = event

      // Act - When
      const { status: output } = await deliverEventTest(input)

      // Assert - Then
      const expected = 422
      assert.strictEqual(output, expected)
    })
  }
})
