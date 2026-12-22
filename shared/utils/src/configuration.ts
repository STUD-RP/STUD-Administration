export interface RuntimeConfiguration {
  VERSION: string
  WEB_URL: string
  KEYCLOAK_URL: string
}
declare global {
  var RUNTIME_CONFIGURATION: Partial<RuntimeConfiguration> | undefined
}

const RUNTIME_CONFIGURATION_GLOBAL_NAME = "RUNTIME_CONFIGURATION" satisfies keyof typeof globalThis

const process = globalThis.process ?? { env: {} }
const runtimeConfiguration = globalThis[RUNTIME_CONFIGURATION_GLOBAL_NAME] ?? {}

export const NAME = "STUD'RP"
export const THEME_COLOR = "#c1002a"
export const VERSION: string =
  process.env["VERSION"] ?? runtimeConfiguration.VERSION ?? "0.0.0-develop"
export const NODE_ENV = process.env["NODE_ENV"] ?? "development"
export const IS_PRODUCTION = NODE_ENV === "production"

/**
 * A default value only suits development, so production names every variable it misses and stops.
 */
export const assertProductionVariables = (names: readonly string[]): void => {
  if (!IS_PRODUCTION) {
    return
  }
  const namesMissing = names.filter((name) => {
    return (process.env[name] ?? "").length <= 0
  })
  if (namesMissing.length > 0) {
    throw new Error(`"${namesMissing.join('", "')}" must be set in production.`)
  }
}

export const WEB_URL: string =
  process.env["WEB_URL"] ??
  runtimeConfiguration.WEB_URL ??
  process.env["VITE_WEB_URL"] ??
  import.meta.env.VITE_WEB_URL ??
  "http://localhost:5176"
export const API_PATH_PREFIX = "/api"
export const API_URL = `${WEB_URL}${API_PATH_PREFIX}`

const V1_PATH_REGEX = /^\/+v1(?:\/|$)/u

/**
 * Whether the path is one where the other services call the API, through their gateway only.
 * It may start with several slashes, as forwarding a request merges them.
 */
export const getIsV1Path = (path: string): boolean => {
  return V1_PATH_REGEX.test(path)
}

export const API_INTERNAL_URL = process.env["API_INTERNAL_URL"] ?? "http://localhost:4500"

/**
 * The address browsers reach Keycloak at, which is also the one it signs its tokens with.
 */
export const KEYCLOAK_URL: string =
  process.env["KEYCLOAK_URL"] ?? runtimeConfiguration.KEYCLOAK_URL ?? "http://localhost:8081/auth"
export const KEYCLOAK_ISSUER = `${KEYCLOAK_URL}/realms/studrp`

export const getRuntimeConfigurationScript = (): string => {
  const configuration: RuntimeConfiguration = { VERSION, WEB_URL, KEYCLOAK_URL }
  return `globalThis.${RUNTIME_CONFIGURATION_GLOBAL_NAME}=${JSON.stringify(configuration)}`
}

export const API_KEY_HEADER_NAME = "x-api-key"
export const API_KEY = process.env["API_KEY"] ?? "secret"

export const KIBIBYTE = 1024
export const MEGABYTE = 1024 * KIBIBYTE

export const PASSWORD_HASH_MEMORY_KIB_MAX = (64 * MEGABYTE) / KIBIBYTE
export const PASSWORD_HASH_MEMORY_KIB = IS_PRODUCTION
  ? PASSWORD_HASH_MEMORY_KIB_MAX
  : Math.trunc(Number(process.env["PASSWORD_HASH_MEMORY_KIB"] ?? PASSWORD_HASH_MEMORY_KIB_MAX))
