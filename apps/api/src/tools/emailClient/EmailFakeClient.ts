import type { EmailInput, EmailOutput } from "@repo/models/Email"
import type { EmailClient } from "./EmailClient.ts"
import { restoreEmailClient, setEmailClient } from "./index.ts"

export class EmailFakeClient implements EmailClient {
  private readonly sentEmails: EmailInput[] = []

  public static fake(): EmailFakeClient {
    const client = new EmailFakeClient()
    setEmailClient(client)
    return client
  }

  public static restore(): void {
    restoreEmailClient()
  }

  public async send(input: EmailInput): Promise<EmailOutput> {
    this.sentEmails.push(input)
    return {
      subject: `Subject of ${input.type}`,
      html: `<p>Body of ${input.type}</p>`,
      plainText: `Body of ${input.type}`,
    }
  }

  public getSentEmails(): readonly EmailInput[] {
    return this.sentEmails
  }
}
