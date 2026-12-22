import { exponentialBackoff, Job } from "@boringnode/queue"
import type { JobOptions } from "@boringnode/queue/types"

export const PERSISTENT_JOB_OPTIONS = {
  maxRetries: 175,
  retry: { backoff: exponentialBackoff({ baseDelay: "10s", maxDelay: "1h" }) },
  removeOnComplete: true,
  removeOnFail: false,
} satisfies JobOptions

/**
 * Goes on for about a week, then stays in the queue as failed, so an outage of another service never loses its work.
 */
export abstract class PersistentJob<Payload> extends Job<Payload> {
  protected abstract attempt(): Promise<void>

  public async execute(): Promise<void> {
    try {
      await this.attempt()
    } catch (error) {
      const { name, jobId, attempt } = this.context
      const reason = error instanceof Error ? error.message : String(error)
      console.error(`Attempt ${attempt} of the job "${jobId}" ("${name}") failed: "${reason}".`)
      throw error
    }
  }

  public override async failed(): Promise<void> {
    const { name, jobId } = this.context
    console.error(`The job "${jobId}" ("${name}") is no longer retried.`)
  }
}
