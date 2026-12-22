import crypto from "node:crypto"
import type { User, UserLastConnection } from "@repo/models/AuthUser"
import type { Timezone } from "@repo/models/I18n"
import { TimezoneListedZod } from "@repo/models/I18n"
import { USERS_MOCK } from "@repo/models/mock/AuthUser"
import { calculateDate } from "@repo/utils/date"
import type { JobOutcome } from "@repo/utils/function"
import { handleJob } from "@repo/utils/function"
import { slugify } from "@repo/utils/string"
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

const DEVICES = [
  { operatingSystemName: "Windows", browserName: "Chrome" },
  { operatingSystemName: "Linux", browserName: "Firefox" },
  { operatingSystemName: "macOS", browserName: "Safari" },
  { operatingSystemName: "iOS", browserName: "Mobile Safari" },
  { operatingSystemName: "Android", browserName: "Mobile Chrome" },
  { operatingSystemName: "Windows", browserName: "Edge" },
] as const

const LAST_CONNECTIONS_GENERATED_FIRST_AT = new Date("2026-09-01T07:00:00.000Z")
const LAST_CONNECTIONS_GENERATED_HOURS_APART = 9

const USERS_GENERATED_FIRST_CREATED_AT = new Date("2026-01-05T08:00:00.000Z")
const USERS_GENERATED_PER_DAY = 4
const USERS_GENERATED_MINUTES_APART = 37
const ASSOCIATION_INDEX_STEP = 5

interface UserGenerated extends Pick<User, "displayName" | "i18nLocale" | "role" | "createdAt"> {
  email: NonNullable<User["email"]>
  timezone: Timezone
  associationsCount: number
  lastConnection: UserLastConnection | null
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

const getUserGeneratedLastConnection = (index: number): UserLastConnection | null => {
  const device = DEVICES[index % DEVICES.length]
  if (index % 4 === 3 || device == null) {
    return null
  }
  return {
    ...device,
    at: calculateDate({
      date: new Date(LAST_CONNECTIONS_GENERATED_FIRST_AT),
      duration: { amount: index * LAST_CONNECTIONS_GENERATED_HOURS_APART, unit: "hour" },
    }),
  }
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
        lastConnection: getUserGeneratedLastConnection(index),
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

      let userAssociationsCount = 0
      await database.transaction().execute(async (transaction) => {
        await transaction.insertInto("User").values(users).execute()

        const usersGeneratedInserted = await transaction
          .insertInto("User")
          .values(
            usersGenerated.map((user) => {
              return {
                id: crypto.randomUUIDv7(),
                displayName: user.displayName,
                email: user.email,
                i18nLocale: user.i18nLocale,
                timezone: TimezoneListedZod.parse(user.timezone),
                role: user.role,
                createdAt: user.createdAt,
                lastConnectionAt: user.lastConnection?.at,
                lastConnectionOperatingSystemName: user.lastConnection?.operatingSystemName,
                lastConnectionBrowserName: user.lastConnection?.browserName,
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
        additionalInformation: `${users.length + usersGenerated.length} users, ${userAssociationsCount} user associations`,
      }
    },
  })
}
