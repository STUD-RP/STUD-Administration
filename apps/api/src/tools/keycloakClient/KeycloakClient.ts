import type { Association } from "@repo/models/Association"
import type { User } from "@repo/models/AuthUser"
import type { Email } from "@repo/models/Entity"

export interface KeycloakIdentity {
  userId: User["id"]
  displayName: User["displayName"]
  email: Email | null
  isStaff: boolean

  /** The associations whose board the person belongs to. */
  boardAssociationSlugs: Array<Association["slug"]>
}

export interface KeycloakSession {
  identity: KeycloakIdentity

  /** Works once: using it again ends the session of the person everywhere. */
  refreshToken: string
  expiresAt: Date
}

export interface GetAuthorizationURLInput {
  state: string
  nonce: string
  codeVerifier: string
}

export interface OpenSessionInput extends Pick<GetAuthorizationURLInput, "nonce" | "codeVerifier"> {
  code: string
}

export interface KeycloakBoardMember extends Pick<User, "id" | "displayName"> {
  email: Email

  /** Whether the person may sign in, even if they have not accepted their invitation yet. */
  isEnabled: boolean
}

export interface KeycloakAccount extends KeycloakBoardMember {
  isEmailVerified: boolean

  /** An account of the team is out of reach: only the operator of Keycloak manages it. */
  isStaff: boolean
}

export interface CreateAccountInput {
  email: Email
  firstName: string
  lastName: string
}

export interface BoardMembershipInput {
  accountId: KeycloakAccount["id"]
  associationSlug: Association["slug"]
}

/**
 * Every method is safe to call again after a failure, and throws when Keycloak is unreachable.
 */
export interface KeycloakClient {
  getAuthorizationURL(input: GetAuthorizationURLInput): string

  /** Proves to the other services that a request comes from this one. The same token serves until it is about to expire. */
  getServiceToken(): Promise<string>

  /** Forgets a token that a service refused, for the next one to be new. */
  discardServiceToken(serviceToken: string): void

  /** `null` when Keycloak refuses the code. */
  openSession(input: OpenSessionInput): Promise<KeycloakSession | null>

  /** `null` when Keycloak refuses the refresh token: the session is over. */
  refreshSession(refreshToken: KeycloakSession["refreshToken"]): Promise<KeycloakSession | null>

  endSession(refreshToken: KeycloakSession["refreshToken"]): Promise<void>

  createAssociationGroups(associationSlug: Association["slug"]): Promise<void>
  addBoardMember(input: BoardMembershipInput): Promise<void>
  removeBoardMember(input: BoardMembershipInput): Promise<void>

  /** Nobody when the association has no groups yet. */
  getBoardMembers(associationSlug: Association["slug"]): Promise<KeycloakBoardMember[]>

  getAccountByEmail(email: Email): Promise<KeycloakAccount | null>

  /** Finds the account that already has this email instead, when there is one. */
  createAccount(input: CreateAccountInput): Promise<KeycloakAccount>

  /** Emails a link to choose a password. */
  sendInvitation(accountId: KeycloakAccount["id"]): Promise<void>
}
