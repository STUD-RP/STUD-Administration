import type { JobOptions } from "@boringnode/queue/types"
import type { PublishAssociationInput } from "../domain/Association/publishAssociation.ts"
import { publishAssociation } from "../domain/Association/publishAssociation.ts"
import { keycloakClient } from "../tools/keycloakClient/index.ts"
import { PERSISTENT_JOB_OPTIONS, PersistentJob } from "./_PersistentJob.ts"

export class CreateAssociationGroupsJob extends PersistentJob<PublishAssociationInput> {
  public static override options = {
    ...PERSISTENT_JOB_OPTIONS,
    name: "CreateAssociationGroupsJob",
  } satisfies JobOptions

  protected async attempt(): Promise<void> {
    await keycloakClient.current.createAssociationGroups(this.payload.slug)
    await publishAssociation(this.payload)
  }
}
