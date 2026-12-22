import type { Argon2Parameters } from "node:crypto"
import {
  argon2 as argon2Callback,
  createCipheriv,
  createDecipheriv,
  hash,
  hkdfSync,
  randomBytes,
  timingSafeEqual,
} from "node:crypto"
import { promisify } from "node:util"
import { API_KEY, PASSWORD_HASH_MEMORY_KIB, PASSWORD_HASH_MEMORY_KIB_MAX } from "./configuration.ts"
import { createConcurrencyLimit } from "./function.ts"

const argon2 = promisify(argon2Callback)

const ARGON2_ALGORITHM = "argon2id"
const ARGON2_VERSION = 0x13
const ARGON2_PASSES = 3
const ARGON2_PARALLELISM = 4
const ARGON2_SALT_LENGTH = 16
const ARGON2_TAG_LENGTH = 32
const ARGON2_PHC_SEGMENTS_COUNT = 6
const ARGON2_CONCURRENCY_MAX = 2

const limitArgon2Concurrency = createConcurrencyLimit(ARGON2_CONCURRENCY_MAX)

const computeArgon2Tag = async (parameters: Argon2Parameters): Promise<Buffer> => {
  return await limitArgon2Concurrency(async () => {
    return await argon2(ARGON2_ALGORITHM, parameters)
  })
}

const encodeBase64NoPadding = (buffer: Buffer): string => {
  return buffer.toString("base64").replaceAll("=", "")
}

export const passwordHash = async (password: string): Promise<string> => {
  const salt = randomBytes(ARGON2_SALT_LENGTH)
  const tag = await computeArgon2Tag({
    message: Buffer.from(password),
    nonce: salt,
    parallelism: ARGON2_PARALLELISM,
    tagLength: ARGON2_TAG_LENGTH,
    memory: PASSWORD_HASH_MEMORY_KIB,
    passes: ARGON2_PASSES,
  })
  const parameters = `m=${PASSWORD_HASH_MEMORY_KIB},t=${ARGON2_PASSES},p=${ARGON2_PARALLELISM}`
  return `$${ARGON2_ALGORITHM}$v=${ARGON2_VERSION}$${parameters}$${encodeBase64NoPadding(salt)}$${encodeBase64NoPadding(tag)}`
}

export const passwordVerify = async (
  password: string,
  hashedPassword: string,
): Promise<boolean> => {
  try {
    const segments = hashedPassword.split("$")
    if (segments.length !== ARGON2_PHC_SEGMENTS_COUNT) {
      return false
    }
    const [, algorithm, versionPart, parametersPart, saltB64, tagB64] = segments
    if (
      algorithm !== ARGON2_ALGORITHM ||
      versionPart !== `v=${ARGON2_VERSION}` ||
      parametersPart == null ||
      saltB64 == null ||
      tagB64 == null
    ) {
      return false
    }
    const parameters = Object.fromEntries(
      parametersPart.split(",").map((entry) => {
        return entry.split("=")
      }),
    ) as { m?: string; t?: string; p?: string }
    const memory = Number(parameters.m)
    const passes = Number(parameters.t)
    const parallelism = Number(parameters.p)
    if (
      !Number.isInteger(memory) ||
      memory < 1 ||
      memory > PASSWORD_HASH_MEMORY_KIB_MAX ||
      !Number.isInteger(passes) ||
      passes < 1 ||
      passes > ARGON2_PASSES ||
      !Number.isInteger(parallelism) ||
      parallelism < 1 ||
      parallelism > ARGON2_PARALLELISM
    ) {
      return false
    }
    const salt = Buffer.from(saltB64, "base64")
    const expectedTag = Buffer.from(tagB64, "base64")
    const computedTag = await computeArgon2Tag({
      message: Buffer.from(password),
      nonce: salt,
      parallelism,
      tagLength: expectedTag.length,
      memory,
      passes,
    })
    return timingSafeEqual(computedTag, expectedTag)
  } catch {
    return false
  }
}

export const passwordNeedsRehash = (hashedPassword: string): boolean => {
  const segments = hashedPassword.split("$")
  if (segments.length !== ARGON2_PHC_SEGMENTS_COUNT) {
    return true
  }
  const [, algorithm, versionPart, parametersPart] = segments
  if (
    algorithm !== ARGON2_ALGORITHM ||
    versionPart !== `v=${ARGON2_VERSION}` ||
    parametersPart == null
  ) {
    return true
  }
  return (
    parametersPart !== `m=${PASSWORD_HASH_MEMORY_KIB},t=${ARGON2_PASSES},p=${ARGON2_PARALLELISM}`
  )
}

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

const API_KEY_HASH = Buffer.from(hash("sha256", API_KEY, "hex"))

export const getIsApiKeyValid = (apiKey: string | null | undefined): boolean => {
  if (apiKey == null) {
    return false
  }
  return timingSafeEqual(Buffer.from(hash("sha256", apiKey, "hex")), API_KEY_HASH)
}
