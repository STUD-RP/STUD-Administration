import type { Job } from "@boringnode/queue"
import { Locator } from "@boringnode/queue"
import { HandleEventJob } from "./HandleEventJob.ts"
import { PublishEventJob } from "./PublishEventJob.ts"
import { SendEmailJob } from "./SendEmailJob.ts"

export const JOBS = [HandleEventJob, PublishEventJob, SendEmailJob]

export const registerJobs = (): void => {
  for (const job of JOBS) {
    Locator.register<Job>(job.options.name, job)
  }
}
