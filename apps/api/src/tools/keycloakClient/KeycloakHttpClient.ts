import crypto from "node:crypto"
import type { Association } from "@repo/models/Association"
import { ROUTE_AUTH_WEB_CALLBACK, UserZod } from "@repo/models/AuthUser"
import type { Email } from "@repo/models/Entity"
import { BooleanZod, EmailZod, EntityZod, EntityZodObject } from "@repo/models/Entity"
import { KEYCLOAK_WEB_CLIENT_ID } from "@repo/utils/configuration"
import {
  calculateDate,
  calculateMillisecondsFromDuration,
  calculateSecondsFromDuration,
} from "@repo/utils/date"
import type { JWTPayload, JWTVerifyGetKey } from "jose"
import { createRemoteJWKSet, jwtVerify } from "jose"
import type { BeforeErrorHook, KyInstance } from "ky"
import ky, { isHTTPError } from "ky"
import * as z from "zod"
import type {
  BoardMembershipInput,
  CreateAccountInput,
  GetAuthorizationURLInput,
  KeycloakAccount,
  KeycloakBoardMember,
  KeycloakClient,
  KeycloakIdentity,
  KeycloakSession,
  OpenSessionInput,
} from "./KeycloakClient.ts"

const REALM = "studrp"
const SERVICE_CLIENT_ID = "admin-service"
const GATEWAY_AUDIENCE = "gateway"
const STAFF_ROLE = "STUDRP_ADMIN"
const BOARD_ROLE = "BUREAU"
const BOARD_GROUP_NAME = "bureau"
const STUDENT_GROUP_NAME = "student"
const TOKEN_ALGORITHM = "RS256"

/**
 * The realm fixes the identifier of this role, and the service account may not look it up.
 */
const TWO_FACTOR_REQUIRED_ROLE = {
  id: "5e1d0c0a-0000-4000-8000-000000000003",
  name: "MFA_REQUIRED",
} as const

const REQUEST_TIMEOUT_MILLISECONDS = calculateMillisecondsFromDuration({
  duration: { amount: 5, unit: "second" },
})

/** The answer waits for the email to leave. */
const INVITATION_TIMEOUT_MILLISECONDS = calculateMillisecondsFromDuration({
  duration: { amount: 30, unit: "second" },
})
const INVITATION_LIFESPAN_SECONDS = calculateSecondsFromDuration({
  duration: { amount: 3, unit: "day" },
})
const SERVICE_TOKEN_EXPIRATION_MARGIN_SECONDS = calculateSecondsFromDuration({
  duration: { amount: 1, unit: "minute" },
})

const HTTP_STATUS_BAD_REQUEST = 400
const HTTP_STATUS_UNAUTHORIZED = 401
const HTTP_STATUS_NOT_FOUND = 404
const HTTP_STATUS_CONFLICT = 409

/** Keycloak returns the first 100 members otherwise. */
const EVERY_MEMBER = -1

const throwUnless = (statusExpected: number) => {
  return (status: number): boolean => {
    return status !== statusExpected
  }
}

/**
 * The original error carries the request, whose headers and body hold tokens that must stay out of the logs.
 */
const throwWithoutRequest: BeforeErrorHook = ({ error }) => {
  const answer = isHTTPError(error) ? ` ${JSON.stringify(error.data)}` : ""
  throw new Error(`${error.message}${answer}`)
}

const AccessTokenZodObject = z.object({
  typ: z.literal("Bearer"),
  azp: z.literal(KEYCLOAK_WEB_CLIENT_ID),
  sub: EntityZod.id,
  exp: z.number(),
  name: z.string().trim().min(1).optional(),
  preferred_username: z.string(),
  email: EmailZod.optional(),
  realm_access: z.object({ roles: z.array(z.string()) }).optional(),
  associations: z.record(z.string(), z.array(z.string())).optional(),
})
const IdTokenZodObject = z.object({
  typ: z.literal("ID"),
  sub: EntityZod.id,
  nonce: z.string(),
})
const TokensZodObject = z.object({
  access_token: z.string(),
  refresh_token: z.string(),
  id_token: z.string(),
})
type Tokens = z.infer<typeof TokensZodObject>
const GrantRefusedZodObject = z.object({ error: z.literal("invalid_grant") })
const ServiceTokenZodObject = z.object({ access_token: z.string(), expires_in: z.number() })
const BoardMemberZodObject = z.object({
  id: UserZod.id,
  username: z.string(),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  email: EmailZod,
  enabled: BooleanZod,
})
const AccountZodObject = BoardMemberZodObject.extend({
  emailVerified: BooleanZod,
  access: z.object({ manage: BooleanZod }),
})

const getBoardMember = (account: z.infer<typeof BoardMemberZodObject>): KeycloakBoardMember => {
  const { id, username, firstName = "", lastName = "", email, enabled } = account
  const fullName = `${firstName} ${lastName}`.trim()
  return { id, displayName: fullName.length > 0 ? fullName : username, email, isEnabled: enabled }
}

const getIdentity = (accessToken: z.infer<typeof AccessTokenZodObject>): KeycloakIdentity => {
  const associationRoles = Object.entries(accessToken.associations ?? {})
  return {
    userId: accessToken.sub,
    displayName: accessToken.name ?? accessToken.preferred_username,
    email: accessToken.email ?? null,
    isStaff: accessToken.realm_access?.roles.includes(STAFF_ROLE) ?? false,
    boardAssociationSlugs: associationRoles.flatMap(([associationSlug, roles]) => {
      return roles.includes(BOARD_ROLE) ? [associationSlug] : []
    }),
  }
}

export interface KeycloakHttpClientOptions {
  /** What the tokens name as their issuer, and where the browser of the person goes. */
  issuer: string

  /** Where the API itself reaches Keycloak. Never what the tokens name. */
  internalURL: string
  serviceSecret: string
  webURL: string
}

export class KeycloakHttpClient implements KeycloakClient {
  private readonly issuer: string
  private readonly redirectURL: string
  private readonly homeURL: string
  private readonly serviceSecret: string
  private readonly getSigningKey: JWTVerifyGetKey
  private readonly openId: KyInstance
  private readonly administration: KyInstance
  private serviceToken: { value: string; expiresAt: Date } | null = null

  public constructor(options: KeycloakHttpClientOptions) {
    const openIdURL = `${options.internalURL}/realms/${REALM}/protocol/openid-connect`
    this.issuer = options.issuer
    this.redirectURL = `${options.webURL}${ROUTE_AUTH_WEB_CALLBACK}`
    this.homeURL = `${options.webURL}/`
    this.serviceSecret = options.serviceSecret
    this.getSigningKey = createRemoteJWKSet(new URL(`${openIdURL}/certs`), {
      timeoutDuration: REQUEST_TIMEOUT_MILLISECONDS,
    })

    const client = ky.create({
      timeout: REQUEST_TIMEOUT_MILLISECONDS,
      retry: 0,
      hooks: {
        beforeError: [throwWithoutRequest],
      },
    })
    this.openId = client.extend({ prefix: openIdURL })
    this.administration = client.extend({
      prefix: `${options.internalURL}/admin/realms/${REALM}`,
      retry: { limit: 1, methods: [] },
      hooks: {
        beforeRequest: [
          async ({ request }) => {
            request.headers.set("authorization", `Bearer ${await this.getServiceToken()}`)
          },
        ],
        afterResponse: [
          async ({ request, response, retryCount }) => {
            if (response.status !== HTTP_STATUS_UNAUTHORIZED || retryCount > 0) {
              return undefined
            }
            const [, serviceToken = ""] = request.headers.get("authorization")?.split(" ") ?? []
            this.discardServiceToken(serviceToken)
            request.headers.set("authorization", `Bearer ${await this.getServiceToken()}`)
            return ky.retry({ request, delay: 0 })
          },
        ],
      },
    })
  }

  public getAuthorizationURL(input: GetAuthorizationURLInput): string {
    const url = new URL(`${this.issuer}/protocol/openid-connect/auth`)
    url.search = new URLSearchParams({
      client_id: KEYCLOAK_WEB_CLIENT_ID,
      response_type: "code",
      scope: "openid",
      redirect_uri: this.redirectURL,
      state: input.state,
      nonce: input.nonce,
      code_challenge: crypto.hash("sha256", input.codeVerifier, "base64url"),
      code_challenge_method: "S256",
    }).toString()
    return url.toString()
  }

  public async getServiceToken(): Promise<string> {
    if (this.serviceToken != null && new Date() < this.serviceToken.expiresAt) {
      return this.serviceToken.value
    }
    const response = await this.openId.post("token", {
      body: new URLSearchParams({
        grant_type: "client_credentials",
        client_id: SERVICE_CLIENT_ID,
        client_secret: this.serviceSecret,
      }),
    })
    const serviceToken = ServiceTokenZodObject.parse(await response.json())
    this.serviceToken = {
      value: serviceToken.access_token,
      expiresAt: calculateDate({
        date: new Date(),
        duration: {
          amount: serviceToken.expires_in - SERVICE_TOKEN_EXPIRATION_MARGIN_SECONDS,
          unit: "second",
        },
      }),
    }
    return this.serviceToken.value
  }

  public discardServiceToken(serviceToken: string): void {
    if (this.serviceToken?.value === serviceToken) {
      this.serviceToken = null
    }
  }

  public async openSession(input: OpenSessionInput): Promise<KeycloakSession | null> {
    const tokens = await this.requestTokens({
      grant_type: "authorization_code",
      redirect_uri: this.redirectURL,
      code: input.code,
      code_verifier: input.codeVerifier,
    })
    if (tokens == null) {
      return null
    }
    const [session, idTokenPayload] = await Promise.all([
      this.readSession(tokens),
      this.verifyToken(tokens.id_token, KEYCLOAK_WEB_CLIENT_ID),
    ])
    const idToken = IdTokenZodObject.parse(idTokenPayload)
    if (idToken.nonce !== input.nonce || idToken.sub !== session.identity.userId) {
      return null
    }
    return session
  }

  public async refreshSession(
    refreshToken: KeycloakSession["refreshToken"],
  ): Promise<KeycloakSession | null> {
    const tokens = await this.requestTokens({
      grant_type: "refresh_token",
      refresh_token: refreshToken,
    })
    return tokens == null ? null : await this.readSession(tokens)
  }

  public async endSession(refreshToken: KeycloakSession["refreshToken"]): Promise<void> {
    await this.openId.post("logout", {
      body: new URLSearchParams({ client_id: KEYCLOAK_WEB_CLIENT_ID, refresh_token: refreshToken }),
    })
  }

  /**
   * The service account may create the group of the students, never read it.
   */
  public async createAssociationGroups(associationSlug: Association["slug"]): Promise<void> {
    await this.getOrCreateBoardGroup(associationSlug)
    const associationGroupId = await this.getOrCreateGroup(["associations", associationSlug])
    await this.createGroup(associationGroupId, STUDENT_GROUP_NAME)
  }

  public async addBoardMember(input: BoardMembershipInput): Promise<void> {
    const groupId = await this.getOrCreateBoardGroup(input.associationSlug)
    await this.administration.put(`users/${input.accountId}/groups/${groupId}`)
  }

  public async removeBoardMember(input: BoardMembershipInput): Promise<void> {
    const groupId = await this.getGroupId(["associations", input.associationSlug, BOARD_GROUP_NAME])
    if (groupId == null) {
      return
    }
    await this.administration.delete(`users/${input.accountId}/groups/${groupId}`, {
      throwHttpErrors: throwUnless(HTTP_STATUS_NOT_FOUND),
    })
  }

  public async getBoardMembers(
    associationSlug: Association["slug"],
  ): Promise<KeycloakBoardMember[]> {
    const groupId = await this.getGroupId(["associations", associationSlug, BOARD_GROUP_NAME])
    if (groupId == null) {
      return []
    }
    const response = await this.administration.get(`groups/${groupId}/members`, {
      searchParams: { briefRepresentation: true, max: EVERY_MEMBER },
    })
    return z
      .array(BoardMemberZodObject)
      .parse(await response.json())
      .map((account) => {
        return getBoardMember(account)
      })
  }

  public async getAccountByEmail(email: Email): Promise<KeycloakAccount | null> {
    const response = await this.administration.get("users", {
      searchParams: { email, exact: true },
    })
    const [account] = z.array(AccountZodObject).parse(await response.json())
    if (account == null) {
      return null
    }
    return {
      ...getBoardMember(account),
      isEmailVerified: account.emailVerified,
      isStaff: !account.access.manage,
    }
  }

  public async createAccount(input: CreateAccountInput): Promise<KeycloakAccount> {
    const { email, firstName, lastName } = input
    await this.administration.post("users", {
      json: { username: email, email, firstName, lastName, enabled: true },
      throwHttpErrors: throwUnless(HTTP_STATUS_CONFLICT),
    })
    const account = await this.getAccountByEmail(email)
    if (account == null) {
      throw new Error("Keycloak has neither created nor found the account.")
    }
    return account
  }

  public async sendInvitation(accountId: KeycloakAccount["id"]): Promise<void> {
    await this.administration.put(`users/${accountId}/execute-actions-email`, {
      timeout: INVITATION_TIMEOUT_MILLISECONDS,
      searchParams: {
        client_id: KEYCLOAK_WEB_CLIENT_ID,
        redirect_uri: this.homeURL,
        lifespan: INVITATION_LIFESPAN_SECONDS,
      },
      json: ["VERIFY_EMAIL", "UPDATE_PASSWORD"],
    })
  }

  private async requestTokens(grant: Record<string, string>): Promise<Tokens | null> {
    const response = await this.openId.post("token", {
      body: new URLSearchParams({ client_id: KEYCLOAK_WEB_CLIENT_ID, ...grant }),
      throwHttpErrors: throwUnless(HTTP_STATUS_BAD_REQUEST),
    })
    const body = await response.json()
    if (response.ok) {
      return TokensZodObject.parse(body)
    }
    GrantRefusedZodObject.parse(body)
    return null
  }

  private async verifyToken(token: string, audience: string): Promise<JWTPayload> {
    const { payload } = await jwtVerify(token, this.getSigningKey, {
      algorithms: [TOKEN_ALGORITHM],
      issuer: this.issuer,
      audience,
      requiredClaims: ["exp"],
    })
    return payload
  }

  private async readSession(tokens: Tokens): Promise<KeycloakSession> {
    const accessToken = AccessTokenZodObject.parse(
      await this.verifyToken(tokens.access_token, GATEWAY_AUDIENCE),
    )
    return {
      identity: getIdentity(accessToken),
      refreshToken: tokens.refresh_token,
      expiresAt: new Date(
        calculateMillisecondsFromDuration({
          duration: { amount: accessToken.exp, unit: "second" },
        }),
      ),
    }
  }

  private async getGroupId(path: string[]): Promise<string | null> {
    const response = await this.administration.get(`group-by-path/${path.join("/")}`, {
      throwHttpErrors: throwUnless(HTTP_STATUS_NOT_FOUND),
    })
    return response.ok ? EntityZodObject.parse(await response.json()).id : null
  }

  private async getOrCreateGroup(path: string[]): Promise<string> {
    const groupId = await this.getGroupId(path)
    if (groupId != null) {
      return groupId
    }
    const name = path.at(-1)
    const parentPath = path.slice(0, -1)
    if (name == null || parentPath.length <= 0) {
      throw new Error(`Keycloak has no "/${path.join("/")}" group.`)
    }
    const parentId = await this.getOrCreateGroup(parentPath)
    const groupIdCreated = (await this.createGroup(parentId, name)) ?? (await this.getGroupId(path))
    if (groupIdCreated == null) {
      throw new Error(`Keycloak has neither created nor found the "/${path.join("/")}" group.`)
    }
    return groupIdCreated
  }

  /**
   * Returns `null` when the group already exists.
   */
  private async createGroup(parentId: string, name: string): Promise<string | null> {
    const response = await this.administration.post(`groups/${parentId}/children`, {
      json: { name },
      throwHttpErrors: throwUnless(HTTP_STATUS_CONFLICT),
    })
    return response.ok ? EntityZodObject.parse(await response.json()).id : null
  }

  /**
   * Attaching the role again changes nothing, so a board group never stays without it after a partial failure.
   */
  private async getOrCreateBoardGroup(associationSlug: Association["slug"]): Promise<string> {
    const groupId = await this.getOrCreateGroup(["associations", associationSlug, BOARD_GROUP_NAME])
    await this.administration.post(`groups/${groupId}/role-mappings/realm`, {
      json: [TWO_FACTOR_REQUIRED_ROLE],
    })
    return groupId
  }
}
