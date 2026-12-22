import type { JobOptions } from "@boringnode/queue/types"
import type { EventPublished } from "@repo/models/Event"
import { gatewayClient } from "../tools/gatewayClient/index.ts"
import { PERSISTENT_JOB_OPTIONS, PersistentJob } from "./_PersistentJob.ts"

export class PublishEventJob extends PersistentJob<EventPublished> {
  public static override options = {
    ...PERSISTENT_JOB_OPTIONS,
    name: "PublishEventJob",
  } satisfies JobOptions

  protected async attempt(): Promise<void> {
    await gatewayClient.current.publishEvent(this.payload)
  }
}
