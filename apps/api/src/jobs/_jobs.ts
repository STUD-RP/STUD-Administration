import type { Job } from "@boringnode/queue"
import { Locator } from "@boringnode/queue"
import { CreateAssociationGroupsJob } from "./CreateAssociationGroupsJob.ts"
import { HandleEventJob } from "./HandleEventJob.ts"
import { PublishEventJob } from "./PublishEventJob.ts"

export const JOBS = [CreateAssociationGroupsJob, HandleEventJob, PublishEventJob]

export const registerJobs = (): void => {
  for (const job of JOBS) {
    Locator.register<Job>(job.options.name, job)
  }
}
