import crypto from "node:crypto"
import { setTimeout } from "node:timers/promises"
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
import { AUTH_COOKIE_NAME, AUTH_PROVIDER_CLASSIC, AUTH_TOKEN_TYPE } from "@repo/models/AuthUser"
import type { LogData, LogDataScope } from "@repo/models/LogData"
import { I18N_LOCALE_DEFAULT, TIMEZONE_DEFAULT, TimezoneListedZod } from "@repo/models/I18n"
import { passwordHash } from "@repo/utils/crypto"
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

export interface CreateClassicUserTestInput {
  password: string
  email?: string
  displayName?: User["displayName"]
  role?: User["role"]
  i18nLocale?: User["i18nLocale"]
  timezone?: User["timezone"]
  createdAt?: User["createdAt"]
  associationIds?: Array<Association["id"]>
}
export interface CreateClassicUserTestOutput {
  userId: User["id"]
  email: string
  password: string
}
export const createClassicUserTest = async (
  input: CreateClassicUserTestInput,
): Promise<CreateClassicUserTestOutput> => {
  const id = crypto.randomUUIDv7()
  const email = input.email ?? `classic-${id}@example.com`
  const passwordHashed = await passwordHash(input.password)
  const associationIds = input.associationIds ?? []
  await database.transaction().execute(async (transaction) => {
    await transaction
      .insertInto("User")
      .values({
        id,
        displayName: input.displayName ?? `Classic ${id.slice(0, 8)}`,
        i18nLocale: input.i18nLocale ?? I18N_LOCALE_DEFAULT,
        timezone: TimezoneListedZod.parse(input.timezone ?? TIMEZONE_DEFAULT),
        role: input.role ?? "associationAdministrator",
        createdAt: input.createdAt,
        email,
      })
      .executeTakeFirst()
    await transaction
      .insertInto("UserAccount")
      .values({
        userId: id,
        provider: AUTH_PROVIDER_CLASSIC,
        providerAccountId: id,
        information: passwordHashed,
      })
      .executeTakeFirst()
    if (associationIds.length > 0) {
      await transaction
        .insertInto("UserAssociation")
        .values(
          associationIds.map((associationId) => {
            return { userId: id, associationId }
          }),
        )
        .executeTakeFirst()
    }
  })
  return { userId: id, email, password: input.password }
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
    Partial<AssociationBankSettingsSecret> {}
export const createAssociationTest = async (
  name: Association["name"],
  settings: AssociationSettingsTest = {},
): Promise<AssociationSummary> => {
  const association = {
    ...ASSOCIATION_EDITABLE_TEST,
    ...ASSOCIATION_SUBSCRIPTION_TEST,
    bankAccount: null,
    sumupAccount: null,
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

export interface SignInClassicTestInput {
  email: string
  password: string
  userAgent?: string
}
export interface SignInClassicTestOutput {
  authorization: AuthAuthorization
}
export const signInClassicTest = async (
  input: SignInClassicTestInput,
): Promise<SignInClassicTestOutput> => {
  const signInOutput = await call(
    apiRouter.auth.classic.signIn,
    {
      body: {
        email: input.email,
        password: input.password,
        callback: null,
        i18nLocale: I18N_LOCALE_DEFAULT,
        timezone: TIMEZONE_DEFAULT,
      },
    },
    { context: getTestContext({ "user-agent": input.userAgent }) },
  )
  const authToken = new URL(signInOutput.redirectURL).searchParams.get(AUTH_COOKIE_NAME)
  if (authToken == null) {
    throw new Error(`missing "${AUTH_COOKIE_NAME}" in "redirectURL"`)
  }
  return { authorization: `${AUTH_TOKEN_TYPE} ${authToken}` }
}

export interface CreateAuthTestInput
  extends Partial<CreateClassicUserTestInput>, Pick<SignInClassicTestInput, "userAgent"> {}
export interface CreateAuthTestOutput
  extends CreateClassicUserTestOutput, SignInClassicTestOutput {}
export const createAuthTest = async (
  input: CreateAuthTestInput = {},
): Promise<CreateAuthTestOutput> => {
  const user = await createClassicUserTest({ password: "password-test", ...input })
  const { authorization } = await signInClassicTest({ ...user, userAgent: input.userAgent })
  return { ...user, authorization }
}

export interface GetHistoryTestInput extends LogDataScope {
  superAdministrator: Pick<SignInClassicTestOutput, "authorization">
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

export const getUserEmailPendingToken = async (userId: User["id"]): Promise<string> => {
  const user = await database
    .selectFrom("User")
    .select(["emailPendingToken"])
    .where("id", "=", userId)
    .executeTakeFirstOrThrow()
  if (user.emailPendingToken == null) {
    throw new Error(`User "${userId}" has no email pending token.`)
  }
  return user.emailPendingToken
}

export const getUserPasswordResetToken = async (userId: User["id"]): Promise<string> => {
  const user = await database
    .selectFrom("User")
    .select(["passwordResetToken"])
    .where("id", "=", userId)
    .executeTakeFirstOrThrow()
  if (user.passwordResetToken == null) {
    throw new Error(`User "${userId}" has no password reset token.`)
  }
  return user.passwordResetToken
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
