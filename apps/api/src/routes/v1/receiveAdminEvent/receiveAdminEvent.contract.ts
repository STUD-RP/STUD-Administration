import { oc } from "@orpc/contract"
import { EventReceivedOutputZodObject, EventReceivedZodObject } from "@repo/models/Event"
import * as z from "zod"

export const EVENTS_PATH = "/v1/webhooks/events"

export const receiveAdminEventContract = oc
  .route({
    method: "POST",
    path: EVENTS_PATH,
    description: "Receive a business fact of another service, for the gateway.",
    inputStructure: "detailed",
  })
  .input(z.object({ body: EventReceivedZodObject }))
  .output(EventReceivedOutputZodObject)
