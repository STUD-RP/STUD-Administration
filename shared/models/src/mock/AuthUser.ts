import type { User, UserAccount, UserSearchItem } from "../AuthUser.ts"
import { I18N_LOCALE_DEFAULT, TIMEZONE_DEFAULT } from "../I18n.ts"
import { ASSOCIATION_ADECAWEB_MOCK, ASSOCIATION_CNAMUS_MOCK } from "./Association.ts"

type UserMock = Pick<User, "id" | "displayName" | "email" | "i18nLocale" | "timezone" | "role">
type UserAccountMock = Pick<
  UserAccount,
  "userId" | "provider" | "providerAccountId" | "information"
>

export const USER_THEO_MOCK = {
  id: "01a1c53d-1a27-710e-bdcb-23b63f5abfa3",
  displayName: "Théo LUDWIG",
  email: "contact@theoludwig.fr",
  i18nLocale: I18N_LOCALE_DEFAULT,
  timezone: TIMEZONE_DEFAULT,
  role: "superAdministrator",
} as const satisfies UserMock

export const USER_MINA_MOCK = {
  id: "01a1c53d-1a37-736b-9665-418bf73a02d5",
  displayName: "Mina TOUAMA",
  email: "mina.touama@example.com",
  i18nLocale: I18N_LOCALE_DEFAULT,
  timezone: TIMEZONE_DEFAULT,
  role: "superAdministrator",
} as const satisfies UserMock

export const USER_AUDE_MOCK = {
  id: "01a1c53d-1a4b-77f4-b90c-93cef29140b3",
  displayName: "Aude BRUANT",
  email: "aude.bruant@example.com",
  i18nLocale: I18N_LOCALE_DEFAULT,
  timezone: TIMEZONE_DEFAULT,
  role: "superAdministrator",
} as const satisfies UserMock

export const USERS_MOCK = [
  USER_THEO_MOCK,
  USER_MINA_MOCK,
  USER_AUDE_MOCK,
] as const satisfies UserMock[]

export const USER_SEARCH_ITEM_THEO_MOCK = {
  ...USER_THEO_MOCK,
  associations: [],
  createdAt: new Date("2026-01-12T08:30:00.000Z"),
  lastConnection: {
    lastUsed: new Date("2026-12-08T11:59:00.000Z"),
    operatingSystemName: "Linux",
    browserName: "Firefox",
  },
} as const satisfies UserSearchItem

export const USER_SEARCH_ITEM_MINA_MOCK = {
  ...USER_MINA_MOCK,
  associations: [],
  createdAt: new Date("2026-01-12T14:05:00.000Z"),
  lastConnection: {
    lastUsed: new Date("2026-12-07T08:12:00.000Z"),
    operatingSystemName: "macOS",
    browserName: "Safari",
  },
} as const satisfies UserSearchItem

export const USER_SEARCH_ITEM_CAMILLE_MOCK = {
  id: "01a1c53d-1a5c-7a3e-8f21-6d4b9c0e7a11",
  displayName: "Camille MARTIN",
  email: "camille.martin@example.com",
  i18nLocale: "en-GB",
  timezone: "Europe/London",
  role: "associationAdministrator",
  associations: [ASSOCIATION_ADECAWEB_MOCK, ASSOCIATION_CNAMUS_MOCK],
  createdAt: new Date("2026-03-04T10:15:00.000Z"),
  lastConnection: {
    lastUsed: new Date("2026-11-30T17:40:00.000Z"),
    operatingSystemName: "Android",
    browserName: "Mobile Chrome",
  },
} as const satisfies UserSearchItem

export const USER_SEARCH_ITEM_LUCAS_MOCK = {
  id: "01a1c53d-1a6e-7c58-9a47-2b8f3d1e6c52",
  displayName: "Lucas BERNARD",
  email: "lucas.bernard@example.com",
  i18nLocale: I18N_LOCALE_DEFAULT,
  timezone: TIMEZONE_DEFAULT,
  role: "associationAdministrator",
  associations: [ASSOCIATION_CNAMUS_MOCK],
  createdAt: new Date("2026-05-20T16:45:00.000Z"),
  lastConnection: null,
} as const satisfies UserSearchItem

export const USER_SEARCH_ITEM_INES_MOCK = {
  id: "01a1c53d-1a7f-7e92-b3d5-4c7a9e2f8d63",
  displayName: "Inès PETIT",
  email: "ines.petit@example.com",
  i18nLocale: I18N_LOCALE_DEFAULT,
  timezone: TIMEZONE_DEFAULT,
  role: "associationAdministrator",
  associations: [],
  createdAt: new Date("2026-09-01T07:00:00.000Z"),
  lastConnection: null,
} as const satisfies UserSearchItem

export const USER_SEARCH_ITEMS_MOCK = [
  USER_SEARCH_ITEM_THEO_MOCK,
  USER_SEARCH_ITEM_MINA_MOCK,
  USER_SEARCH_ITEM_CAMILLE_MOCK,
  USER_SEARCH_ITEM_LUCAS_MOCK,
  USER_SEARCH_ITEM_INES_MOCK,
] as const satisfies UserSearchItem[]

/**
 * Every seeded account signs in with the password `test`, hashed with `bun run password-hash`.
 */
export const USER_ACCOUNTS_MOCK = [
  {
    userId: USER_THEO_MOCK.id,
    provider: "classic",
    providerAccountId: USER_THEO_MOCK.id,
    information:
      "$argon2id$v=19$m=65536,t=3,p=4$bPVCf754/rosAoRFXKFTYw$snTWQR9v2yOqDwGbGB/aMD63TPmFqIUzlfmg9NbE99M",
  },
  {
    userId: USER_MINA_MOCK.id,
    provider: "classic",
    providerAccountId: USER_MINA_MOCK.id,
    information:
      "$argon2id$v=19$m=65536,t=3,p=4$rlywTpiqpNZelX8gvfLRqg$90HWEJbmNbNQ5WsDwI00A6Xa4xtotg8KRqvTeIDuIMo",
  },
  {
    userId: USER_AUDE_MOCK.id,
    provider: "classic",
    providerAccountId: USER_AUDE_MOCK.id,
    information:
      "$argon2id$v=19$m=65536,t=3,p=4$T2Yy7WL89GRYCm/fJ0iLbQ$7li2qkk5HFoeh91DOj/I8+p7vI8M6/Ot18OPJwKm1f0",
  },
] as const satisfies UserAccountMock[]
