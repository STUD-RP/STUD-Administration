import type { Job } from "@boringnode/queue"
import { Locator } from "@boringnode/queue"
import { SendEmailJob } from "./SendEmailJob.ts"

export const JOBS = [SendEmailJob]

export const registerJobs = (): void => {
  for (const job of JOBS) {
    Locator.register<Job>(job.options.name, job)
  }
}
