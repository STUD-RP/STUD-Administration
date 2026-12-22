import { Job } from "@boringnode/queue"
import type { JobOptions } from "@boringnode/queue/types"
import type { EmailInput } from "@repo/models/Email"
import { EmailInputZodObject } from "@repo/models/Email"
import { emailClient } from "../tools/emailClient/index.ts"

export class SendEmailJob extends Job<EmailInput> {
  public static override options = {
    name: "SendEmailJob",
    maxRetries: 3,
    removeOnComplete: true,
    removeOnFail: true,
  } satisfies JobOptions

  public async execute(): Promise<void> {
    const input = EmailInputZodObject.parse(this.payload)
    await emailClient.current.send(input)
  }
}
