import { exponentialBackoff, Job } from "@boringnode/queue"
import type { JobOptions } from "@boringnode/queue/types"
import { AssociationZod } from "@repo/models/Association"
import * as z from "zod"
import { keycloakClient } from "../tools/keycloakClient/index.ts"

const CreateAssociationGroupsJobPayloadZodObject = z.object({ slug: AssociationZod.slug })
export type CreateAssociationGroupsJobPayload = z.infer<
  typeof CreateAssociationGroupsJobPayloadZodObject
>

export class CreateAssociationGroupsJob extends Job<CreateAssociationGroupsJobPayload> {
  public static override options = {
    name: "CreateAssociationGroupsJob",
    retry: { maxRetries: 10, backoff: exponentialBackoff({ baseDelay: "5s", maxDelay: "1h" }) },
    removeOnComplete: true,
    removeOnFail: true,
  } satisfies JobOptions

  public async execute(): Promise<void> {
    const { slug } = CreateAssociationGroupsJobPayloadZodObject.parse(this.payload)
    await keycloakClient.current.createAssociationGroups(slug)
  }
}
