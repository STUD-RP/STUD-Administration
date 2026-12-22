import type { EventReceivedType } from "@repo/models/Event"
import { EventReceivedZodObject } from "@repo/models/Event"
import assert from "node:assert/strict"
import { afterEach, describe, it } from "bun:test"
import {
  createAssociationTest,
  createJobTest,
  getQueuedJobsDataTest,
  runInTransactionTest,
  runQueuedJobsTest,
} from "../../../_test/utils.ts"
import type { HandleEventInput } from "../../../domain/Event/eventHandlers.ts"
import { EVENT_HANDLERS, handleEvent } from "../../../domain/Event/eventHandlers.ts"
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

const EVENT_SALE_RECORDED_READ = EventReceivedZodObject.parse(EVENT_SALE_RECORDED)
const { "sale.recorded": SALE_RECORDED_HANDLER } = EVENT_HANDLERS

const PAYMENT_DATA = {
  paymentId: "6f7a8b9c-0d1e-4f2a-9b3c-4d5e6f7a8b9c",
  purpose: "MEMBERSHIP",
  method: "ONLINE",
  status: "SUCCEEDED",
  amountCents: 1100,
  split: { commissionRate: 0.045, associationAmountCents: 1051, platformAmountCents: 49 },
  studentId: "3f1c2a8e-7b6d-4e15-9c4a-1d2e3f4a5b6c",
} as const
const ACCOUNTING_ENTRY_DATA = {
  entryId: "4e5f6a7b-8c9d-4e0f-9a1b-2c3d4e5f6a7b",
  journal: "VENTE",
  date: "2026-11-10",
  sourceEventId: null,
  totalDebitCents: 50,
  lines: [
    { account: "411-CNAMUS-0042", debitCents: 50, creditCents: 0 },
    { account: "706", debitCents: 0, creditCents: 50 },
  ],
} as const
const DATA_BY_TYPE: Record<EventReceivedType, Record<string, unknown>> = {
  "student.anonymized": { studentId: PAYMENT_DATA.studentId },
  "sale.recorded": EVENT_SALE_RECORDED.data,
  "sale.cancelled": EVENT_SALE_RECORDED.data,
  "payment.succeeded": PAYMENT_DATA,
  "payment.refunded": { ...PAYMENT_DATA, status: "REFUNDED" },
  "accounting.entry.created": ACCOUNTING_ENTRY_DATA,
}

describe("receiveAdminEvent", () => {
  afterEach(() => {
    EVENT_HANDLERS["sale.recorded"] = SALE_RECORDED_HANDLER
  })

  for (const [type, data] of Object.entries(DATA_BY_TYPE)) {
    it(`should receive an event "${type}"`, async () => {
      // Arrange - Given
      await createAssociationTest("CNAMUS")
      const input = { ...EVENT_SALE_RECORDED, type, data, source: "stud", correlationId: null }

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

  for (const [type, personalData] of [
    ["student.anonymized", PAYMENT_DATA.studentId],
    ["sale.recorded", EVENT_SALE_RECORDED.data.studentId],
    ["payment.succeeded", PAYMENT_DATA.studentId],
    ["payment.refunded", PAYMENT_DATA.studentId],
    ["accounting.entry.created", ACCOUNTING_ENTRY_DATA.lines[0].account],
  ] as const) {
    it(`should never save which student an event "${type}" is about`, async () => {
      // Arrange - Given
      await deliverEventTest({ ...EVENT_SALE_RECORDED, type, data: DATA_BY_TYPE[type] })

      // Act - When
      const jobsData = await getQueuedJobsDataTest()

      // Assert - Then
      const output = jobsData.map((data) => {
        return data.includes(personalData)
      })
      const expected = [false]
      assert.deepEqual(output, expected)
    })
  }

  it("should fail to handle the payment of an association that does not exist", async () => {
    // Arrange - Given
    const event = EventReceivedZodObject.parse({
      ...EVENT_SALE_RECORDED,
      type: "payment.succeeded",
      data: PAYMENT_DATA,
    })

    // Act - When
    const output = runInTransactionTest(async (transaction) => {
      await handleEvent(event.type, { transaction, event })
    })

    // Assert - Then
    const expected = new Error('Association "cnamus" does not exist.')
    await assert.rejects(output, expected)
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
    EVENT_HANDLERS["sale.recorded"] = async ({ event }) => {
      output.push(event)
    }

    // Act - When
    await deliverEventTest(EVENT_SALE_RECORDED)
    await HandleEventJob.dispatch(EVENT_SALE_RECORDED_READ)
    await runQueuedJobsTest()

    // Assert - Then
    const expected = [EVENT_SALE_RECORDED_READ]
    assert.deepEqual(output, expected)
  })

  it("should receive again an event that could not be handled", async () => {
    // Arrange - Given
    const error = new Error("The sale is not valid.")
    EVENT_HANDLERS["sale.recorded"] = async () => {
      throw error
    }
    await deliverEventTest(EVENT_SALE_RECORDED)
    const job = createJobTest(HandleEventJob, EVENT_SALE_RECORDED_READ)
    await assert.rejects(job.execute(), error)

    // Act - When
    await job.failed?.(error)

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
    [
      "a payment without the commission",
      {
        ...EVENT_SALE_RECORDED,
        type: "payment.succeeded",
        data: { ...PAYMENT_DATA, split: undefined },
      },
    ],
    [
      "a payment of a negative amount",
      {
        ...EVENT_SALE_RECORDED,
        type: "payment.refunded",
        data: { ...PAYMENT_DATA, amountCents: -1 },
      },
    ],
    [
      "an accounting entry of an unknown journal",
      {
        ...EVENT_SALE_RECORDED,
        type: "accounting.entry.created",
        data: { ...ACCOUNTING_ENTRY_DATA, journal: "BANQUE" },
      },
    ],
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
