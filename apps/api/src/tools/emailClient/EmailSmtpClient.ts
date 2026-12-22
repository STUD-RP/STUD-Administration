import type { EmailInput, EmailOutput, EmailSend } from "@repo/models/Email"
import { API_KEY, API_KEY_HEADER_NAME, NAME } from "@repo/utils/configuration"
import ky from "ky"
import * as nodemailer from "nodemailer"
import { EMAIL_CONNECTION, EMAIL_USER, WEB_INTERNAL_URL } from "../../configuration.ts"
import type { EmailClient } from "./EmailClient.ts"

const renderEmail = async (input: EmailSend): Promise<EmailOutput> => {
  return await ky
    .post<EmailOutput>(`${WEB_INTERNAL_URL}/server/email`, {
      json: input,
      headers: {
        [API_KEY_HEADER_NAME]: API_KEY,
      },
    })
    .json()
}

export class EmailSmtpClient implements EmailClient {
  private readonly transporter = nodemailer.createTransport(EMAIL_CONNECTION)

  public async send(input: EmailInput): Promise<EmailOutput> {
    const email = await renderEmail(input)
    await this.transporter.sendMail({
      from: `"${NAME}" <${EMAIL_USER}>`,
      to: input.toEmail,
      subject: email.subject,
      html: email.html,
      text: email.plainText,
    })
    return email
  }
}
