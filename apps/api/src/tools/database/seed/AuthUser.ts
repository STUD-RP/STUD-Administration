import type { User } from "@repo/models/AuthUser"
import { AUTH_PROVIDER_CLASSIC } from "@repo/models/AuthUser"
import type { Timezone } from "@repo/models/I18n"
import { TimezoneListedZod } from "@repo/models/I18n"
import { USER_ACCOUNTS_MOCK, USERS_MOCK } from "@repo/models/mock/AuthUser"
import { calculateDate } from "@repo/utils/date"
import type { JobOutcome } from "@repo/utils/function"
import { handleJob } from "@repo/utils/function"
import { slugify } from "@repo/utils/string"
import { getUserInfo } from "../../getUserInfo.ts"
import { database } from "../database.ts"

const FIRST_NAMES = [
  "Adèle",
  "Bastien",
  "Camille",
  "Damien",
  "Élodie",
  "Fabien",
  "Gaëlle",
  "Hugo",
  "Inès",
  "Julien",
  "Killian",
  "Léa",
  "Maxime",
  "Noémie",
  "Océane",
  "Pierre",
  "Quentin",
  "Romane",
  "Samuel",
  "Thaïs",
  "Ulysse",
  "Valentin",
  "Wendy",
  "Yanis",
  "Zoé",
] as const

const LAST_NAMES = [
  "MARTIN",
  "BERNARD",
  "DUBOIS",
  "MOREAU",
  "LAURENT",
  "LEFÈVRE",
  "GARNIER",
  "ROUSSEAU",
  "FONTAINE",
  "MULLER",
] as const

const USER_AGENTS = [
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  "Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0",
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15",
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1",
  "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0",
] as const
const USER_AGENT_INDEX_STEP = 3

const SESSIONS_GENERATED_FIRST_LAST_USED = new Date("2026-09-01T07:00:00.000Z")
const SESSIONS_GENERATED_HOURS_APART = 9
const SESSIONS_GENERATED_HOURS_BETWEEN_DEVICES = 72

const USERS_GENERATED_FIRST_CREATED_AT = new Date("2026-01-05T08:00:00.000Z")
const USERS_GENERATED_PER_DAY = 4
const USERS_GENERATED_MINUTES_APART = 37
const ASSOCIATION_INDEX_STEP = 5

interface UserGenerated extends Pick<User, "displayName" | "i18nLocale" | "role" | "createdAt"> {
  email: NonNullable<User["email"]>
  timezone: Timezone
  associationsCount: number
  sessionsCount: number
}

const getUserGeneratedRole = (index: number): User["role"] => {
  return index % 50 === 0 ? "superAdministrator" : "associationAdministrator"
}

const getUserGeneratedAssociationsCount = (index: number): number => {
  if (getUserGeneratedRole(index) === "superAdministrator" || index % 25 === 13) {
    return 0
  }
  if (index % 7 === 0) {
    return 3
  }
  if (index % 3 === 0) {
    return 2
  }
  return 1
}

const getUserGeneratedSessionsCount = (index: number): number => {
  if (index % 4 === 3) {
    return 0
  }
  if (index % 5 === 0) {
    return 2
  }
  return 1
}

const getUserGeneratedTimezone = (index: number): Timezone => {
  if (index % 6 === 0) {
    return "Europe/London"
  }
  if (index % 10 === 3) {
    return "America/New_York"
  }
  if (index % 15 === 4) {
    return "Indian/Reunion"
  }
  return "Europe/Paris"
}

const getUsersGenerated = (): UserGenerated[] => {
  return FIRST_NAMES.flatMap((firstName, firstNameIndex) => {
    return LAST_NAMES.map((lastName, lastNameIndex) => {
      const index = firstNameIndex * LAST_NAMES.length + lastNameIndex
      const createdAtDay = calculateDate({
        date: new Date(USERS_GENERATED_FIRST_CREATED_AT),
        duration: { amount: Math.floor(index / USERS_GENERATED_PER_DAY), unit: "day" },
      })
      return {
        displayName: `${firstName} ${lastName}`,
        email: `${slugify(firstName)}.${slugify(lastName)}@example.com`,
        i18nLocale: index % 3 === 0 ? "en-GB" : "fr-FR",
        timezone: getUserGeneratedTimezone(index),
        role: getUserGeneratedRole(index),
        createdAt: calculateDate({
          date: createdAtDay,
          duration: {
            amount: (index % USERS_GENERATED_PER_DAY) * USERS_GENERATED_MINUTES_APART,
            unit: "minute",
          },
        }),
        associationsCount: getUserGeneratedAssociationsCount(index),
        sessionsCount: getUserGeneratedSessionsCount(index),
      }
    })
  })
}

export const seedUser = async (): Promise<JobOutcome> => {
  return await handleJob({
    name: "Seed User",
    handler: async () => {
      const usersGenerated = getUsersGenerated()
      const associations = await database
        .selectFrom("Association")
        .select(["Association.id"])
        .orderBy("Association.name", "asc")
        .execute()

      const users = USERS_MOCK.map((user) => {
        return Object.assign(structuredClone(user), {
          timezone: TimezoneListedZod.parse(user.timezone),
        })
      })
      const [classicAccount] = USER_ACCOUNTS_MOCK
      const sessionInformations = await Promise.all(
        USER_AGENTS.map(async (userAgent) => {
          return await getUserInfo({
            context: {
              reqHeaders: new Headers({ "user-agent": userAgent }),
              resHeaders: new Headers(),
              now: new Date(),
            },
          })
        }),
      )

      let userAssociationsCount = 0
      let sessionsCount = 0
      await database.transaction().execute(async (transaction) => {
        await transaction.insertInto("User").values(users).execute()
        await transaction
          .insertInto("UserAccount")
          .values(structuredClone(USER_ACCOUNTS_MOCK))
          .execute()

        const usersGeneratedInserted = await transaction
          .insertInto("User")
          .values(
            usersGenerated.map((user) => {
              return {
                displayName: user.displayName,
                email: user.email,
                i18nLocale: user.i18nLocale,
                timezone: TimezoneListedZod.parse(user.timezone),
                role: user.role,
                createdAt: user.createdAt,
              }
            }),
          )
          .returning(["User.id", "User.email"])
          .execute()
        const userIdsByEmail = new Map(
          usersGeneratedInserted.map((user) => {
            return [user.email, user.id]
          }),
        )

        const userAccountsGeneratedInserted = await transaction
          .insertInto("UserAccount")
          .values(
            usersGeneratedInserted.map((user) => {
              return {
                userId: user.id,
                provider: AUTH_PROVIDER_CLASSIC,
                providerAccountId: user.id,
                information: classicAccount.information,
              }
            }),
          )
          .returning(["UserAccount.id", "UserAccount.userId"])
          .execute()
        const userAccountIdsByUserId = new Map(
          userAccountsGeneratedInserted.map((userAccount) => {
            return [userAccount.userId, userAccount.id]
          }),
        )

        const sessions = usersGenerated.flatMap((user, index) => {
          const userId = userIdsByEmail.get(user.email)
          const userAccountId = userId == null ? null : userAccountIdsByUserId.get(userId)
          return Array.from({ length: user.sessionsCount }, (_value, sessionIndex) => {
            const information =
              sessionInformations[
                (index + sessionIndex * USER_AGENT_INDEX_STEP) % sessionInformations.length
              ]
            if (userAccountId == null || information == null) {
              throw new Error(`User "${user.email}" has no account to sign in with.`)
            }
            return {
              userAccountId,
              information,
              lastUsed: calculateDate({
                date: new Date(SESSIONS_GENERATED_FIRST_LAST_USED),
                duration: {
                  amount:
                    index * SESSIONS_GENERATED_HOURS_APART -
                    sessionIndex * SESSIONS_GENERATED_HOURS_BETWEEN_DEVICES,
                  unit: "hour",
                },
              }),
            }
          })
        })
        sessionsCount = sessions.length
        await transaction.insertInto("UserAccountSession").values(sessions).execute()

        const userAssociations = usersGenerated.flatMap((user, index) => {
          const userId = userIdsByEmail.get(user.email)
          return Array.from({ length: user.associationsCount }, (_value, associationOffset) => {
            const association =
              associations[
                (index + associationOffset * ASSOCIATION_INDEX_STEP) % associations.length
              ]
            if (userId == null || association == null) {
              throw new Error(`User "${user.email}" cannot be assigned to an association.`)
            }
            return { userId, associationId: association.id }
          })
        })
        userAssociationsCount = userAssociations.length
        await transaction.insertInto("UserAssociation").values(userAssociations).execute()
      })
      return {
        additionalInformation: `${users.length + usersGenerated.length} users, ${userAssociationsCount} user associations, ${sessionsCount} sessions`,
      }
    },
  })
}
