import crypto from "node:crypto"
import { setTimeout } from "node:timers/promises"
import type { Job } from "@boringnode/queue"
import type { InferContractRouterInputs } from "@orpc/contract"
import { call } from "@orpc/server"
import type {
  Association,
  AssociationEditable,
  AssociationSubscription,
  AssociationSummary,
} from "@repo/models/Association"
import { getAssociationSlugSuggestion } from "@repo/models/Association"
import type { AuthAuthorization, User } from "@repo/models/AuthUser"
import { AUTH_TOKEN_TYPE } from "@repo/models/AuthUser"
import type { Email } from "@repo/models/Entity"
import type { TimezoneListed } from "@repo/models/I18n"
import type { LogData, LogDataScope } from "@repo/models/LogData"
import type { Ticket, TicketCreate, TicketGetOutput } from "@repo/models/Ticket"
import { I18N_LOCALE_DEFAULT, TIMEZONE_DEFAULT, TimezoneListedZod } from "@repo/models/I18n"
import type { Duration } from "@repo/utils/date"
import { calculateDate } from "@repo/utils/date"
import type { Transaction } from "kysely"
import type { AssociationBankSettingsSecret } from "../domain/Association/getAssociationBankSettingsColumns.ts"
import { getAssociationBankSettingsColumns } from "../domain/Association/getAssociationBankSettingsColumns.ts"
import {
  getAssociationColumns,
  getAssociationSubscriptionColumns,
} from "../domain/Association/getAssociationColumns.ts"
import type { ORPCContext } from "../oRPC.ts"
import type { apiContract } from "../routes/contract.ts"
import { apiRouter } from "../routes/router.ts"
import { database } from "../tools/database/database.ts"
import type { Database } from "../tools/database/types.ts"
import { keycloakClient } from "../tools/keycloakClient/index.ts"
import { KeycloakFakeClient } from "../tools/keycloakClient/KeycloakFakeClient.ts"
import { queueDestroy, queueInit, queueStartWorker } from "../tools/queue.ts"

export type ApiInputs = InferContractRouterInputs<typeof apiContract>

export const getTestContext = (
  headers?: Record<string, string | null | undefined>,
  now: ORPCContext["now"] = new Date(),
): ORPCContext => {
  const reqHeaders = new Headers()
  if (headers != null) {
    for (const [key, value] of Object.entries(headers)) {
      if (value != null) {
        reqHeaders.set(key, value)
      }
    }
  }
  return {
    reqHeaders,
    resHeaders: new Headers(),
    now,
  }
}

/**
 * The realm in memory that replaces Keycloak during a test.
 */
export const getKeycloakTest = (): KeycloakFakeClient => {
  const client = keycloakClient.current
  if (!(client instanceof KeycloakFakeClient)) {
    throw new TypeError("The tests never reach a real Keycloak.")
  }
  return client
}

export interface CreateUserTestInput {
  email?: Email
  displayName?: User["displayName"]
  role?: User["role"]
  i18nLocale?: User["i18nLocale"]
  timezone?: User["timezone"]
  createdAt?: User["createdAt"]
  associationIds?: Array<Association["id"]>
}
export interface CreateUserTestOutput {
  userId: User["id"]
  email: Email
}

/**
 * A user who already signed in: their Keycloak account, and their profile.
 */
export const createUserTest = async (
  input: CreateUserTestInput = {},
): Promise<CreateUserTestOutput> => {
  const id = crypto.randomUUIDv7()
  const email = input.email ?? `user-${id}@example.com`
  const displayName = input.displayName ?? `User ${id.slice(0, 8)}`
  const associationIds = input.associationIds ?? []
  const role = input.role ?? "associationAdministrator"
  await database
    .insertInto("User")
    .values({
      id,
      displayName,
      i18nLocale: input.i18nLocale ?? I18N_LOCALE_DEFAULT,
      timezone: TimezoneListedZod.parse(input.timezone ?? TIMEZONE_DEFAULT),
      role,
      createdAt: input.createdAt,
      email,
    })
    .executeTakeFirst()

  let associationSlugs: Array<Association["slug"]> = []
  if (associationIds.length > 0) {
    await database
      .insertInto("UserAssociation")
      .values(
        associationIds.map((associationId) => {
          return { userId: id, associationId }
        }),
      )
      .executeTakeFirst()
    const associations = await database
      .selectFrom("Association")
      .select("Association.slug")
      .where("Association.id", "in", associationIds)
      .execute()
    associationSlugs = associations.map((association) => {
      return association.slug
    })
  }
  getKeycloakTest().accounts.set(id, {
    id,
    displayName,
    email,
    isEmailVerified: true,
    isEnabled: true,
    isStaff: role === "superAdministrator",
    boardAssociationSlugs: new Set(associationSlugs),
  })
  return { userId: id, email }
}

export const ASSOCIATION_EDITABLE_TEST = {
  name: "CNAMUS",
  siret: null,
  address: null,
  logoUrl: null,
  primaryColor: null,
  defaultVatRate: 0,
  overdraftLimit: { cents: 0, currency: "EUR" },
  membershipFee: { cents: 0, currency: "EUR" },
} as const satisfies AssociationEditable

export const ASSOCIATION_SUBSCRIPTION_TEST = {
  status: "active",
  commissionRate: 0.045,
  hostingFee: { cents: 100_00, currency: "EUR" },
} as const satisfies AssociationSubscription

export interface AssociationSettingsTest
  extends
    Partial<AssociationEditable>,
    Partial<AssociationSubscription>,
    Partial<AssociationBankSettingsSecret> {
  /** `null` when the other services do not know the association yet. */
  publishedAt?: Date | null
}
export const createAssociationTest = async (
  name: Association["name"],
  settings: AssociationSettingsTest = {},
): Promise<AssociationSummary> => {
  const association = {
    ...ASSOCIATION_EDITABLE_TEST,
    ...ASSOCIATION_SUBSCRIPTION_TEST,
    bankAccount: null,
    sumupAccount: null,
    publishedAt: new Date(),
    ...settings,
    name,
  }
  return await database
    .insertInto("Association")
    .values({
      slug: getAssociationSlugSuggestion(name),
      ...getAssociationColumns(association),
      ...getAssociationSubscriptionColumns(association),
      ...getAssociationBankSettingsColumns(association),
      publishedAt: association.publishedAt,
    })
    .returning(["Association.id", "Association.name"])
    .executeTakeFirstOrThrow()
}

export interface AssociationSecretsStored {
  iban: string | null
  sumupApiKey: string | null
}
export const getAssociationSecretsStored = async (
  associationId: Association["id"],
): Promise<AssociationSecretsStored> => {
  return await database
    .selectFrom("Association")
    .select([
      "Association.bankAccountIBANEncrypted as iban",
      "Association.sumupAccountApiKeyEncrypted as sumupApiKey",
    ])
    .where("Association.id", "=", associationId)
    .executeTakeFirstOrThrow()
}

const LOCK_WAIT_MILLISECONDS = 200

export interface UnassignAssociationsDuringTestInput {
  userId: User["id"]
  request: () => Promise<unknown>
}
export const unassignAssociationsDuringTest = async (
  input: UnassignAssociationsDuringTestInput,
): Promise<PromiseSettledResult<unknown>> => {
  const { userId, request } = input
  const { requestSettled } = await database.transaction().execute(async (transaction) => {
    await transaction
      .selectFrom("User")
      .select("User.id")
      .where("User.id", "=", userId)
      .forNoKeyUpdate()
      .executeTakeFirstOrThrow()
    const requestsSettled = Promise.allSettled([request()])
    await Promise.race([requestsSettled, setTimeout(LOCK_WAIT_MILLISECONDS)])
    await transaction
      .deleteFrom("UserAssociation")
      .where("UserAssociation.userId", "=", userId)
      .executeTakeFirst()
    return { requestSettled: requestsSettled }
  })
  const [result] = await requestSettled
  return result
}

export interface SignInTestInput extends Pick<CreateUserTestOutput, "userId"> {
  userAgent?: string
  i18nLocale?: User["i18nLocale"]
  timezone?: TimezoneListed
  now?: ORPCContext["now"]
}
export interface SignInTestOutput {
  authorization: AuthAuthorization
}
export const signInTest = async (input: SignInTestInput): Promise<SignInTestOutput> => {
  const { userId, userAgent, i18nLocale, timezone, now } = input
  const { authorizationURL, nonce, codeVerifier } = await call(
    apiRouter.auth.signIn.start,
    undefined,
    { context: getTestContext() },
  )
  const { token } = await call(
    apiRouter.auth.signIn.complete,
    {
      body: {
        code: getKeycloakTest().authorize(authorizationURL, userId),
        nonce,
        codeVerifier,
        i18nLocale: i18nLocale ?? I18N_LOCALE_DEFAULT,
        timezone: timezone ?? TIMEZONE_DEFAULT,
      },
    },
    { context: getTestContext({ "user-agent": userAgent }, now) },
  )
  return { authorization: `${AUTH_TOKEN_TYPE} ${token}` }
}

export interface CreateAuthTestInput
  extends CreateUserTestInput, Omit<SignInTestInput, "userId" | "timezone"> {}
export interface CreateAuthTestOutput extends CreateUserTestOutput, SignInTestOutput {}
export const createAuthTest = async (
  input: CreateAuthTestInput = {},
): Promise<CreateAuthTestOutput> => {
  const isAssociationAdministrator = (input.associationIds ?? []).length > 0
  const user = await createUserTest({
    role: isAssociationAdministrator ? "associationAdministrator" : "superAdministrator",
    ...input,
  })
  const { authorization } = await signInTest({ ...user, userAgent: input.userAgent })
  return { ...user, authorization }
}

/**
 * An association administrator whose last association was taken away while they are signed in.
 */
export const createAuthWithoutAssociationTest = async (
  input: Pick<CreateAuthTestInput, "displayName"> = {},
): Promise<CreateAuthTestOutput> => {
  const association = await createAssociationTest(`Former ${crypto.randomUUIDv7()}`)
  const user = await createAuthTest({ ...input, associationIds: [association.id] })
  await database.deleteFrom("Association").where("Association.id", "=", association.id).execute()
  return user
}

export const TICKET_CREATE_TEST = {
  subject: "Le TPE refuse les paiements",
  category: "payment",
  priority: "high",
  message: "Depuis ce matin le TPE affiche une erreur.",
} as const satisfies TicketCreate

export interface CreateTicketTestInput extends Partial<TicketCreate> {
  user: Pick<SignInTestOutput, "authorization">
  associationId: Association["id"]
  now?: Date
}
export const createTicketTest = async (input: CreateTicketTestInput): Promise<Ticket["id"]> => {
  const { user, now, ...ticket } = input
  const headers = { authorization: user.authorization }
  const { id } = await call(
    apiRouter.ticket.create,
    { headers, body: { ...TICKET_CREATE_TEST, ...ticket } },
    { context: getTestContext(headers, now) },
  )
  return id
}

export interface GetTicketTestInput {
  user: Pick<SignInTestOutput, "authorization">
  ticketId: Ticket["id"]
}
export const getTicketTest = async (input: GetTicketTestInput): Promise<TicketGetOutput> => {
  const { user, ticketId } = input
  const headers = { authorization: user.authorization }
  return await call(
    apiRouter.ticket.get,
    { headers, params: { id: ticketId } },
    { context: getTestContext(headers) },
  )
}

export interface GetHistoryTestInput extends LogDataScope {
  superAdministrator: Pick<SignInTestOutput, "authorization">
}
export interface HistoryChangeTest extends Pick<
  LogData,
  "action" | "field" | "oldValue" | "newValue"
> {
  modifiedBy: User["id"] | null
}
export const getHistoryTest = async (input: GetHistoryTestInput): Promise<HistoryChangeTest[]> => {
  const { superAdministrator, entityTable, entityId } = input
  const headers = { authorization: superAdministrator.authorization }
  const { items } = await call(
    apiRouter.logData.search,
    { headers, query: { entityTable, entityId } },
    { context: getTestContext(headers) },
  )
  return items.map(({ action, field, oldValue, newValue, modifiedBy }) => {
    return { action, field, oldValue, newValue, modifiedBy: modifiedBy?.id ?? null }
  })
}

export const getTestContextAfter = (duration: Duration): ORPCContext => {
  const now = calculateDate({
    date: new Date(),
    duration: { amount: duration.amount + 1, unit: duration.unit },
  })
  return getTestContext(undefined, now)
}

export const runInTransactionTest = async (
  callback: (transaction: Transaction<Database>) => Promise<void>,
): Promise<void> => {
  await database.transaction().execute(callback)
}

/**
 * A job as the queue runs it, to observe a run that fails or happens twice.
 */
export const createJobTest = <Payload>(
  JobClass: new () => Job<Payload>,
  payload: Payload,
): Job<Payload> => {
  const job = new JobClass()
  job.$hydrate(payload, {
    jobId: crypto.randomUUIDv7(),
    name: JobClass.name,
    attempt: 1,
    queue: "default",
    priority: 0,
    acquiredAt: new Date(),
    stalledCount: 0,
  })
  return job
}

const QUEUED_JOBS_POLLING_MILLISECONDS = 10

const getHasQueuedJobs = async (): Promise<boolean> => {
  const queuedJob = await database.selectFrom("queue_jobs").select("id").limit(1).executeTakeFirst()
  return queuedJob != null
}

export const runQueuedJobsTest = async (): Promise<void> => {
  await queueStartWorker()
  while (await getHasQueuedJobs()) {
    await setTimeout(QUEUED_JOBS_POLLING_MILLISECONDS)
  }
  await queueDestroy()
  await queueInit()
}

export const getQueuedJobsDataTest = async (): Promise<string[]> => {
  const jobs = await database.selectFrom("queue_jobs").select("queue_jobs.data").execute()
  return jobs.map(({ data }) => {
    return data
  })
}
