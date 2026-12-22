import crypto from "node:crypto"
import type { Association } from "@repo/models/Association"
import type { Email } from "@repo/models/Entity"
import type { Duration } from "@repo/utils/date"
import { calculateDate } from "@repo/utils/date"
import { restoreKeycloakClient, setKeycloakClient } from "./index.ts"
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

export const KEYCLOAK_FAKE_SESSION_DURATION = {
  amount: 1,
  unit: "hour",
} as const satisfies Duration

export interface KeycloakFakeAccount
  extends Omit<KeycloakAccount, "email">, Pick<KeycloakIdentity, "email"> {
  boardAssociationSlugs: Set<Association["slug"]>
}

interface AuthorizationCode {
  input: GetAuthorizationURLInput
  accountId: KeycloakAccount["id"]
}

interface FakeSession {
  accountId: KeycloakAccount["id"]
  refreshToken: KeycloakSession["refreshToken"]
}

/**
 * A realm in memory, with the rules the application relies on: a code and a refresh token work once, and using a refresh token again ends the session.
 */
export class KeycloakFakeClient implements KeycloakClient {
  public isReachable = true
  public refreshesCount = 0
  public serviceToken = "service-token-1"
  public readonly accounts = new Map<KeycloakAccount["id"], KeycloakFakeAccount>()
  public readonly associationSlugs = new Set<Association["slug"]>()
  public readonly invitedAccountIds: Array<KeycloakAccount["id"]> = []

  /** The associations whose memberships Keycloak refuses to change. */
  public readonly brokenAssociationSlugs = new Set<Association["slug"]>()

  private readonly authorizations = new Map<string, GetAuthorizationURLInput>()
  private readonly codes = new Map<string, AuthorizationCode>()
  private readonly sessions = new Set<FakeSession>()
  private readonly sessionsByRefreshToken = new Map<string, FakeSession>()

  public static fake(): KeycloakFakeClient {
    const client = new KeycloakFakeClient()
    setKeycloakClient(client)
    return client
  }

  public static restore(): void {
    restoreKeycloakClient()
  }

  public get sessionsCount(): number {
    return this.sessions.size
  }

  public endEverySession(): void {
    this.sessions.clear()
  }

  /** What the person does on the pages of Keycloak. Returns the code Keycloak sends them back with. */
  public authorize(authorizationURL: string, accountId: KeycloakAccount["id"]): string {
    const input = this.authorizations.get(authorizationURL)
    if (input == null) {
      throw new Error(`"${authorizationURL}" is not an authorization URL.`)
    }
    const code = crypto.randomUUIDv7()
    this.codes.set(code, { input, accountId })
    return code
  }

  public getAuthorizationURL(input: GetAuthorizationURLInput): string {
    const authorizationURL = `https://keycloak.example/authorize?state=${input.state}`
    this.authorizations.set(authorizationURL, input)
    return authorizationURL
  }

  public async getServiceToken(): Promise<string> {
    this.assertReachable()
    return this.serviceToken
  }

  public discardServiceToken(serviceToken: string): void {
    if (this.serviceToken === serviceToken) {
      this.serviceToken = `${serviceToken}-renewed`
    }
  }

  public async openSession(input: OpenSessionInput): Promise<KeycloakSession | null> {
    this.assertReachable()
    const authorizationCode = this.codes.get(input.code)
    this.codes.delete(input.code)
    if (
      authorizationCode == null ||
      authorizationCode.input.nonce !== input.nonce ||
      authorizationCode.input.codeVerifier !== input.codeVerifier
    ) {
      return null
    }
    const session: FakeSession = { accountId: authorizationCode.accountId, refreshToken: "" }
    this.sessions.add(session)
    return this.issueTokens(session)
  }

  public async refreshSession(
    refreshToken: KeycloakSession["refreshToken"],
  ): Promise<KeycloakSession | null> {
    this.assertReachable()
    this.refreshesCount += 1
    const session = this.sessionsByRefreshToken.get(refreshToken)
    if (session == null || !this.sessions.has(session)) {
      return null
    }
    if (session.refreshToken !== refreshToken) {
      this.sessions.delete(session)
      return null
    }
    return this.issueTokens(session)
  }

  public async endSession(refreshToken: KeycloakSession["refreshToken"]): Promise<void> {
    this.assertReachable()
    const session = this.sessionsByRefreshToken.get(refreshToken)
    if (session != null) {
      this.sessions.delete(session)
    }
  }

  public async createAssociationGroups(associationSlug: Association["slug"]): Promise<void> {
    this.assertReachable()
    this.associationSlugs.add(associationSlug)
  }

  public async addBoardMember(input: BoardMembershipInput): Promise<void> {
    this.assertMembershipsWork(input.associationSlug)
    await this.createAssociationGroups(input.associationSlug)
    this.getAccount(input.accountId).boardAssociationSlugs.add(input.associationSlug)
  }

  public async removeBoardMember(input: BoardMembershipInput): Promise<void> {
    this.assertReachable()
    this.assertMembershipsWork(input.associationSlug)
    this.accounts.get(input.accountId)?.boardAssociationSlugs.delete(input.associationSlug)
  }

  public async getBoardMembers(
    associationSlug: Association["slug"],
  ): Promise<KeycloakBoardMember[]> {
    this.assertReachable()
    return [...this.accounts.values()].flatMap((account) => {
      const { email, boardAssociationSlugs } = account
      return email != null && boardAssociationSlugs.has(associationSlug)
        ? [{ ...account, email }]
        : []
    })
  }

  public async getAccountByEmail(email: Email): Promise<KeycloakAccount | null> {
    this.assertReachable()
    const account = [...this.accounts.values()].find((accountCandidate) => {
      return accountCandidate.email === email
    })
    return account == null ? null : { ...account, email }
  }

  public async createAccount(input: CreateAccountInput): Promise<KeycloakAccount> {
    const accountExisting = await this.getAccountByEmail(input.email)
    if (accountExisting != null) {
      return accountExisting
    }
    const account = {
      id: crypto.randomUUIDv7(),
      displayName: `${input.firstName} ${input.lastName}`,
      email: input.email,
      isEnabled: true,
      isEmailVerified: false,
      isStaff: false,
      boardAssociationSlugs: new Set<Association["slug"]>(),
    }
    this.accounts.set(account.id, account)
    return account
  }

  public async sendInvitation(accountId: KeycloakAccount["id"]): Promise<void> {
    this.assertReachable()
    this.invitedAccountIds.push(this.getAccount(accountId).id)
  }

  public getAccount(accountId: KeycloakAccount["id"]): KeycloakFakeAccount {
    const account = this.accounts.get(accountId)
    if (account == null) {
      throw new Error(`Account "${accountId}" does not exist.`)
    }
    return account
  }

  private issueTokens(session: FakeSession): KeycloakSession {
    const account = this.getAccount(session.accountId)
    session.refreshToken = crypto.randomUUIDv7()
    this.sessionsByRefreshToken.set(session.refreshToken, session)
    return {
      identity: {
        userId: account.id,
        displayName: account.displayName,
        email: account.email,
        isStaff: account.isStaff,
        boardAssociationSlugs: [...account.boardAssociationSlugs],
      },
      refreshToken: session.refreshToken,
      expiresAt: calculateDate({ date: new Date(), duration: KEYCLOAK_FAKE_SESSION_DURATION }),
    }
  }

  private assertReachable(): void {
    if (!this.isReachable) {
      throw new Error("Keycloak is unreachable.")
    }
  }

  private assertMembershipsWork(associationSlug: Association["slug"]): void {
    if (this.brokenAssociationSlugs.has(associationSlug)) {
      throw new Error(`Keycloak fails to change the members of "${associationSlug}".`)
    }
  }
}
