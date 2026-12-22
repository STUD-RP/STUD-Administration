import {
  createCipheriv,
  createDecipheriv,
  hash,
  hkdfSync,
  randomBytes,
  timingSafeEqual,
} from "node:crypto"

const ENCRYPTION_ALGORITHM = "aes-256-gcm"
const ENCRYPTION_KEY_LENGTH = 32
const ENCRYPTION_KEY_SALT = "studrp:crypto:encrypt:v1"
const ENCRYPTION_NONCE_LENGTH = 12
const ENCRYPTION_TAG_LENGTH = 16

const deriveEncryptionKey = (secret: string): Buffer => {
  return Buffer.from(hkdfSync("sha256", secret, ENCRYPTION_KEY_SALT, "", ENCRYPTION_KEY_LENGTH))
}

/**
 * Encrypts a text so that only the holder of `secret` reads it, and notices when it was altered.
 * @returns The nonce, the authentication tag and the encrypted text, together in base64.
 */
export const encrypt = (text: string, secret: string): string => {
  const nonce = randomBytes(ENCRYPTION_NONCE_LENGTH)
  const cipher = createCipheriv(ENCRYPTION_ALGORITHM, deriveEncryptionKey(secret), nonce)
  const textEncrypted = Buffer.concat([cipher.update(text, "utf8"), cipher.final()])
  return Buffer.concat([nonce, cipher.getAuthTag(), textEncrypted]).toString("base64")
}

/**
 * Throws when `encrypted` was altered, or encrypted with another secret.
 */
export const decrypt = (encrypted: string, secret: string): string => {
  const combined = Buffer.from(encrypted, "base64")
  const textStart = ENCRYPTION_NONCE_LENGTH + ENCRYPTION_TAG_LENGTH
  const decipher = createDecipheriv(
    ENCRYPTION_ALGORITHM,
    deriveEncryptionKey(secret),
    combined.subarray(0, ENCRYPTION_NONCE_LENGTH),
    { authTagLength: ENCRYPTION_TAG_LENGTH },
  )
  decipher.setAuthTag(combined.subarray(ENCRYPTION_NONCE_LENGTH, textStart))
  return Buffer.concat([decipher.update(combined.subarray(textStart)), decipher.final()]).toString(
    "utf8",
  )
}

/**
 * Takes the same time wherever the 2 texts differ, so an attacker cannot guess the secret character by character.
 */
export const getIsSecretEqual = (value: string, secret: string): boolean => {
  return timingSafeEqual(hash("sha256", value, "buffer"), hash("sha256", secret, "buffer"))
}
