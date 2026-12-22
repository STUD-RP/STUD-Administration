import { IS_PRODUCTION } from "@repo/utils/configuration"

export const PORT = Math.trunc(Number(process.env["PORT"] ?? "4500"))
export const HOST = process.env["HOST"] ?? "0.0.0.0"

export const WEB_INTERNAL_URL = process.env["WEB_INTERNAL_URL"] ?? "http://localhost:4000"

export const AUTH_SECRET = process.env["AUTH_SECRET"] ?? "secret"

const getEncryptionKey = (): string => {
  const encryptionKey = process.env["ENCRYPTION_KEY"] ?? ""
  if (encryptionKey.length > 0) {
    return encryptionKey
  }
  if (IS_PRODUCTION) {
    throw new Error('"ENCRYPTION_KEY" is required in production.')
  }
  return "secret"
}
export const ENCRYPTION_KEY = getEncryptionKey()

export const EMAIL_HOST = process.env["EMAIL_HOST"] ?? "0.0.0.0"
export const EMAIL_PORT = Math.trunc(Number(process.env["EMAIL_PORT"] ?? "1026"))
export const EMAIL_USER = process.env["EMAIL_USER"] ?? "no-reply@studrp.local"
export const EMAIL_PASSWORD = process.env["EMAIL_PASSWORD"] ?? "password"
export const EMAIL_CONNECTION = {
  host: EMAIL_HOST,
  port: EMAIL_PORT,
  secure: EMAIL_PORT === 465,
  auth: {
    user: EMAIL_USER,
    pass: EMAIL_PASSWORD,
  },
  ignoreTLS: !IS_PRODUCTION,
}
