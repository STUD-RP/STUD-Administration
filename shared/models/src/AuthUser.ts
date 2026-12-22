import type { Duration } from "@repo/utils/date"
import { calculateSecondsFromDuration } from "@repo/utils/date"
import * as z from "zod"
import { AssociationSummaryZodObject, AssociationZod } from "./Association.ts"
import {
  BooleanZod,
  EmailZod,
  EntityZod,
  PAGINATION_PER_PAGE_DEFAULT,
  PaginationInformationZod,
  PaginationInputZod,
  SearchQueryZod,
  StringEmptyToNullZod,
  getCalendarDayFilterZod,
  getDefaultCatchZod,
  getFilterArrayZod,
  getGroupByZod,
  getSortZod,
} from "./Entity.ts"
import { I18nLocaleZod, TimezoneListedZod, TimezoneZod } from "./I18n.ts"

export const ROUTE_AUTH_WEB_CALLBACK = "/server/auth/callback"
export const ROUTE_AUTH_WEB_SIGN_IN = "/auth/sign-in"
export const ROUTE_AUTH_WEB_SIGN_IN_START = "/server/auth/sign-in"
export const ROUTE_AUTH_WEB_USER = "/user"

/**
 * How long Keycloak lets a person stay signed in at most.
 */
export const AUTH_COOKIE_DURATION: Duration = { amount: 10, unit: "hour" }
export const AUTH_COOKIE_MAX_AGE_SECONDS = calculateSecondsFromDuration({
  duration: AUTH_COOKIE_DURATION,
})
export const AUTH_COOKIE_NAME = "authToken"
export const AUTH_TOKEN_TYPE = "Bearer"

export const AuthAuthorizationZod = z.templateLiteral([`${AUTH_TOKEN_TYPE} `, z.string().min(1)])
export type AuthAuthorization = z.infer<typeof AuthAuthorizationZod>

export const AuthHeadersZodObject = z.object({
  authorization: AuthAuthorizationZod.nullish(),
})
export type AuthHeaders = z.infer<typeof AuthHeadersZodObject>

export const USER_ROLES = ["superAdministrator", "associationAdministrator"] as const
export type UserRole = (typeof USER_ROLES)[number]
export const UserRoleZod = z.enum(USER_ROLES)

export const THEMES = ["system", "light", "dark"] as const
export const ThemeZod = z.enum(THEMES)
export type Theme = z.infer<typeof ThemeZod>
export const THEME_DEFAULT = "system" satisfies Theme

export const THEME_COOKIE_DURATION: Duration = { amount: 1, unit: "year" }
export const THEME_COOKIE_MAX_AGE_SECONDS = calculateSecondsFromDuration({
  duration: THEME_COOKIE_DURATION,
})
export const THEME_COOKIE_NAME = "THEME"

export const UserZod = {
  id: EntityZod.id,
  displayName: z.string(),
  email: z.union([StringEmptyToNullZod, EmailZod]).nullish(),
  i18nLocale: I18nLocaleZod,
  timezone: TimezoneZod,
  timezoneAutoDetected: BooleanZod,
  theme: ThemeZod,
  role: UserRoleZod,
  createdAt: z.coerce.date<Date>(),
}
export const UserZodObject = z.object(UserZod)
export type User = z.infer<typeof UserZodObject>

export const UserInfoZodObject = z.object({
  id: UserZod.id,
  displayName: UserZod.displayName,
  email: UserZod.email,
  i18nLocale: UserZod.i18nLocale,
  timezone: UserZod.timezone,
  timezoneAutoDetected: UserZod.timezoneAutoDetected,
  theme: UserZod.theme,
  role: UserZod.role,
  createdAt: UserZod.createdAt,
})
export type UserInfo = z.infer<typeof UserInfoZodObject>

export const USER_SORTABLE_FIELDS = [
  "displayName",
  "email",
  "role",
  "associations",
  "i18nLocale",
  "timezone",
  "createdAt",
  "lastConnection",
] as const
export type UserSortableField = (typeof USER_SORTABLE_FIELDS)[number]

export const USER_GROUPABLE_FIELDS = [
  "role",
  "associations",
  "i18nLocale",
  "timezone",
  "createdAt",
] as const satisfies UserSortableField[]
export type UserGroupableField = (typeof USER_GROUPABLE_FIELDS)[number]

const { sortBy: UserSortByZod, sortDirection: UserSortDirectionZod } = getSortZod(
  USER_SORTABLE_FIELDS,
  "displayName",
)

export const UserSearchFiltersZod = {
  role: getFilterArrayZod(UserRoleZod),
  associationIds: getFilterArrayZod(AssociationZod.id),
}
export const UserSearchFiltersZodObject = z.object(UserSearchFiltersZod)
export type UserSearchFilters = z.infer<typeof UserSearchFiltersZodObject>

export const UserSearchQueryZod = {
  query: getDefaultCatchZod(SearchQueryZod, null),
  page: getDefaultCatchZod(PaginationInputZod.page, 1),
  perPage: getDefaultCatchZod(PaginationInputZod.perPage, PAGINATION_PER_PAGE_DEFAULT),
  sortBy: UserSortByZod,
  sortDirection: UserSortDirectionZod,
  groupBy: getGroupByZod(USER_GROUPABLE_FIELDS),
  ...UserSearchFiltersZod,
  createdAtFrom: getCalendarDayFilterZod(),
  createdAtTo: getCalendarDayFilterZod(),
}
export const UserSearchQueryZodObject = z.object(UserSearchQueryZod)
export type UserSearchQuery = z.infer<typeof UserSearchQueryZodObject>

export const UserLastConnectionZodObject = z.object({
  at: z.coerce.date<Date | string>(),
  operatingSystemName: z.string().nullable(),
  browserName: z.string().nullable(),
})
export type UserLastConnection = z.infer<typeof UserLastConnectionZodObject>

export const UserSearchItemZodObject = z.object({
  id: UserZod.id,
  displayName: UserZod.displayName,
  email: UserZod.email,
  role: UserZod.role,
  associations: z.array(AssociationSummaryZodObject),
  i18nLocale: UserZod.i18nLocale,
  timezone: UserZod.timezone,
  createdAt: UserZod.createdAt,
  lastConnection: UserLastConnectionZodObject.nullable(),
})
export type UserSearchItem = z.infer<typeof UserSearchItemZodObject>

export const UserSearchOutputZodObject = z.object({
  items: z.array(UserSearchItemZodObject),
  totalItems: PaginationInformationZod.totalItems,
  perPage: PaginationInputZod.perPage,
})
export type UserSearchOutput = z.infer<typeof UserSearchOutputZodObject>

export const UserFilterValuesQueryZod = {
  query: getDefaultCatchZod(SearchQueryZod, null),
  values: getFilterArrayZod(AssociationZod.id),
  page: getDefaultCatchZod(PaginationInputZod.page, 1),
  perPage: getDefaultCatchZod(PaginationInputZod.perPage, PAGINATION_PER_PAGE_DEFAULT),
}
export const UserFilterValuesQueryZodObject = z.object(UserFilterValuesQueryZod)
export type UserFilterValuesQuery = z.infer<typeof UserFilterValuesQueryZodObject>

export const UserFilterValuesZodObject = z.object({
  items: z.array(AssociationSummaryZodObject),
  totalItems: PaginationInformationZod.totalItems,
  perPage: PaginationInputZod.perPage,
})
export type UserFilterValues = z.infer<typeof UserFilterValuesZodObject>

export const UserGetOutputZodObject = z.object({
  id: UserZod.id,
  displayName: UserZod.displayName,
  email: UserZod.email,
  role: UserZod.role,
  associations: z.array(AssociationSummaryZodObject),
})
export type UserGetOutput = z.infer<typeof UserGetOutputZodObject>

export const USER_ASSOCIATIONS_MAX_LENGTH = 1_000

export const UserUpdateZodObject = z.object({
  associationIds: z.array(AssociationZod.id).max(USER_ASSOCIATIONS_MAX_LENGTH),
})
export type UserUpdate = z.infer<typeof UserUpdateZodObject>

export const USER_NAME_MAX_LENGTH = 255

/**
 * Keycloak refuses the other characters.
 */
const USER_NAME_REGEX = /^[^!"#$%&()*/:;<=>?[\\\]^{|}~§\p{Cc}]+$/u

const UserNameZod = z.string().trim().min(1).max(USER_NAME_MAX_LENGTH).regex(USER_NAME_REGEX)

export const UserCreateZodObject = z.object({
  email: EmailZod,
  firstName: UserNameZod,
  lastName: UserNameZod,
  associationIds: UserUpdateZodObject.shape.associationIds.min(1),
})
export type UserCreate = z.infer<typeof UserCreateZodObject>

/**
 * `alreadyAssigned`: the person already administers every chosen association. `staff`: the person belongs to the team, whose accounts only the operator of Keycloak manages.
 */
export const USER_CREATE_CONFLICT_REASONS = ["alreadyAssigned", "staff"] as const
export const UserCreateConflictErrorDataZodObject = z.object({
  reason: z.enum(USER_CREATE_CONFLICT_REASONS),
})
export type UserCreateConflictErrorData = z.infer<typeof UserCreateConflictErrorDataZodObject>

export const UserCreateOutputZodObject = z.object({
  id: UserZod.id,
})
export type UserCreateOutput = z.infer<typeof UserCreateOutputZodObject>

export const AuthStateZodObject = z.object({
  sessionId: EntityZod.id,
  authorization: AuthAuthorizationZod,
  user: UserInfoZodObject,
})
export type AuthState = z.infer<typeof AuthStateZodObject>

const CALLBACK_PLACEHOLDER_ORIGIN = "https://placeholder.invalid"
export const CallbackZodBasic = z
  .string()
  .trim()
  .min(1)
  .refine((value) => {
    if (!value.startsWith("/")) {
      return false
    }
    if (value.includes("/../") || value.endsWith("/..")) {
      return false
    }
    if (value.includes("//") || /[\r\n\t]|%2f|%5c/iu.test(value)) {
      return false
    }
    try {
      const parsed = new URL(value, CALLBACK_PLACEHOLDER_ORIGIN)
      return parsed.origin === CALLBACK_PLACEHOLDER_ORIGIN
    } catch {
      return false
    }
  })
export const CallbackZod = CallbackZodBasic.nullish()
export type Callback = z.infer<typeof CallbackZod>

export const AuthSignInStartOutputZodObject = z.object({
  authorizationURL: z.url(),
  state: z.string(),
  nonce: z.string(),
  codeVerifier: z.string(),
})
export type AuthSignInStartOutput = z.infer<typeof AuthSignInStartOutputZodObject>

export const AuthSignInCompleteZodObject = z.object({
  code: z.string().min(1),
  nonce: AuthSignInStartOutputZodObject.shape.nonce,
  codeVerifier: AuthSignInStartOutputZodObject.shape.codeVerifier,
  i18nLocale: I18nLocaleZod,
  timezone: TimezoneListedZod,
})
export type AuthSignInComplete = z.infer<typeof AuthSignInCompleteZodObject>

export const AuthSignInCompleteOutputZodObject = z.object({
  token: z.string().min(1),
})
export type AuthSignInCompleteOutput = z.infer<typeof AuthSignInCompleteOutputZodObject>
