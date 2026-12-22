import { API_KEY_HEADER_NAME } from "@repo/utils/configuration"
import type { Duration } from "@repo/utils/date"
import { calculateSecondsFromDuration } from "@repo/utils/date"
import { capitalize } from "@repo/utils/string"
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
export const ROUTE_AUTH_WEB_USER = "/user"

/**
 * The JWT algorithm used for signing authentication tokens.
 */
export const JWT_ALG = "HS256"

export const AUTH_COOKIE_DURATION: Duration = { amount: 1, unit: "year" }
export const AUTH_COOKIE_MAX_AGE_SECONDS = calculateSecondsFromDuration({
  duration: AUTH_COOKIE_DURATION,
})
export const AUTH_COOKIE_NAME = "authToken"
export const AUTH_TOKEN_TYPE = "Bearer"

export const AUTH_PROVIDER_CLASSIC = "classic" as const

export const AUTH_PROVIDERS = [AUTH_PROVIDER_CLASSIC] as const
export type AuthProvider = (typeof AUTH_PROVIDERS)[number]
export const AuthProviderZod = z.enum(AUTH_PROVIDERS)

export const EMAIL_VERIFICATION_TOKEN_DURATION = {
  amount: 1,
  unit: "hour",
} as const satisfies Duration
export const PASSWORD_RESET_TOKEN_DURATION = {
  amount: 1,
  unit: "hour",
} as const satisfies Duration
export const USER_INVITATION_TOKEN_DURATION = {
  amount: 7,
  unit: "day",
} as const satisfies Duration

export const PASSWORD_MIN_LENGTH = 2
export const PASSWORD_MAX_LENGTH = 64
export const PasswordZod = z.coerce
  .string<string>()
  .min(PASSWORD_MIN_LENGTH)
  .max(PASSWORD_MAX_LENGTH)

export const AuthAuthorizationZod = z.templateLiteral([
  `${AUTH_TOKEN_TYPE} `,
  z.jwt({ alg: JWT_ALG }),
])
export type AuthAuthorization = z.infer<typeof AuthAuthorizationZod>

export const AuthHeadersZodObject = z.object({
  authorization: AuthAuthorizationZod.nullish(),
})
export type AuthHeaders = z.infer<typeof AuthHeadersZodObject>

export const APIKeyHeadersZodObject = z.object({
  [API_KEY_HEADER_NAME]: z.coerce.string<string>().nullish(),
})
export type APIKeyHeaders = z.infer<typeof APIKeyHeadersZodObject>

export const USER_DISPLAY_NAME_MIN_LENGTH = 2
export const USER_DISPLAY_NAME_MAX_LENGTH = 50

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
  displayName: z.coerce
    .string<string>()
    .trim()
    .min(USER_DISPLAY_NAME_MIN_LENGTH)
    .max(USER_DISPLAY_NAME_MAX_LENGTH)
    .overwrite(capitalize),
  email: z.union([StringEmptyToNullZod, EmailZod]).nullish(),
  emailPending: z.union([StringEmptyToNullZod, EmailZod]).nullish(),
  emailPendingToken: EntityZod.id.nullish(),
  emailPendingTokenExpirationDate: z.coerce.date<Date>().nullish(),
  passwordResetToken: EntityZod.id.nullish(),
  passwordResetTokenExpirationDate: z.coerce.date<Date>().nullish(),
  i18nLocale: I18nLocaleZod,
  timezone: TimezoneZod,
  timezoneAutoDetected: BooleanZod,
  theme: ThemeZod,
  role: UserRoleZod,
  createdAt: z.coerce.date<Date>(),
}
export const UserZodObject = z.object(UserZod)
export type User = z.infer<typeof UserZodObject>

/**
 * A new email ends every flow whose link went to the previous mailbox: the pending email verification and the password reset.
 */
export const USER_EMAIL_CHANGE_STATE_CLEARED = {
  emailPending: null,
  emailPendingToken: null,
  emailPendingTokenExpirationDate: null,
  passwordResetToken: null,
  passwordResetTokenExpirationDate: null,
} as const satisfies Partial<User>

export const UserInfoZodObject = z.object({
  id: UserZod.id,
  displayName: UserZod.displayName,
  email: UserZod.email,
  emailPending: UserZod.emailPending,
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
  lastUsed: z.coerce.date<Date | string>(),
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

export const USER_UPDATE_ROLE_USERS_MAX_LENGTH = 1_000
export const UserUpdateRoleZodObject = z.object({
  userIds: z.array(UserZod.id).min(1).max(USER_UPDATE_ROLE_USERS_MAX_LENGTH),
  role: UserZod.role,
})
export type UserUpdateRole = z.infer<typeof UserUpdateRoleZodObject>

export const UserGetOutputZodObject = z.object({
  id: UserZod.id,
  displayName: UserZod.displayName,
  email: UserZod.email,
  role: UserZod.role,
  associations: z.array(AssociationSummaryZodObject),
})
export type UserGetOutput = z.infer<typeof UserGetOutputZodObject>

export const USER_ASSOCIATIONS_MAX_LENGTH = 1_000

export const UserUpdateZodObject = z
  .object({
    displayName: UserZod.displayName,
    role: UserZod.role,
    associationIds: z.array(AssociationZod.id).max(USER_ASSOCIATIONS_MAX_LENGTH),
  })
  .refine(
    (userUpdate) => {
      const isSuperAdministrator = userUpdate.role === "superAdministrator"
      return !isSuperAdministrator || userUpdate.associationIds.length <= 0
    },
    { path: ["associationIds"] },
  )
export type UserUpdate = z.infer<typeof UserUpdateZodObject>

export const UserCreateZodObject = UserUpdateZodObject.safeExtend({
  email: EmailZod,
})
export type UserCreate = z.infer<typeof UserCreateZodObject>

export const UserCreateOutputZodObject = z.object({
  id: UserZod.id,
})
export type UserCreateOutput = z.infer<typeof UserCreateOutputZodObject>

export const UserAccountZod = {
  id: EntityZod.id,
  userId: UserZod.id,
  provider: AuthProviderZod,
  providerAccountId: z.coerce.string<string>().min(1),
  information: z.coerce.string<string>().min(1),
}
export const UserAccountZodObject = z.object(UserAccountZod)
export type UserAccount = z.infer<typeof UserAccountZodObject>

export const AUTH_JWT_PURPOSE = "session"
export const AuthJWTZodObject = z.object({
  purpose: z.literal(AUTH_JWT_PURPOSE),
  provider: AuthProviderZod,
  userId: UserZod.id,
  sessionId: EntityZod.id,
})
export type AuthJWT = z.infer<typeof AuthJWTZodObject>

export const AuthStateZodObject = z.object({
  authJWT: AuthJWTZodObject,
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

export const UserSignInClassicZodObject = z.object({
  email: EmailZod,
  password: PasswordZod,
  callback: CallbackZod,
  i18nLocale: I18nLocaleZod,
  timezone: TimezoneListedZod,
})
export type UserSignInClassic = z.infer<typeof UserSignInClassicZodObject>

export const ClassicSignInResponseZodObject = z.object({
  redirectURL: z.url(),
})
export type ClassicSignInResponse = z.infer<typeof ClassicSignInResponseZodObject>

export const PasswordForgotZodObject = z.object({
  email: EmailZod,
  i18nLocale: I18nLocaleZod,
  timezone: TimezoneZod,
})
export type PasswordForgot = z.infer<typeof PasswordForgotZodObject>

export const PasswordResetZodObject = z.object({
  token: EntityZod.id,
  password: PasswordZod,
})
export type PasswordReset = z.infer<typeof PasswordResetZodObject>

export const UserUpdateEmailZodObject = z.object({
  email: EmailZod,
})
export type UserUpdateEmail = z.infer<typeof UserUpdateEmailZodObject>
