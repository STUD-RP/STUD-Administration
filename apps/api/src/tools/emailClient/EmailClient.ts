import type { EmailInput, EmailOutput } from "@repo/models/Email"

export interface EmailClient {
  send(input: EmailInput): Promise<EmailOutput>
}
