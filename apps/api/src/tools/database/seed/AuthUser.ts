import { TimezoneListedZod } from "@repo/models/I18n"
import { USER_ACCOUNTS_MOCK, USERS_MOCK } from "@repo/models/mock/AuthUser"
import { handleJob } from "@repo/utils/function"
import { database } from "../database.ts"

export const seedUser = async (): Promise<void> => {
  await handleJob({
    name: "Seed User",
    handler: async () => {
      const users = USERS_MOCK.map((user) => {
        return Object.assign(structuredClone(user), {
          timezone: TimezoneListedZod.parse(user.timezone),
        })
      })
      await database.transaction().execute(async (transaction) => {
        await transaction.insertInto("User").values(users).execute()
        await transaction
          .insertInto("UserAccount")
          .values(structuredClone(USER_ACCOUNTS_MOCK))
          .execute()
      })
      return {
        additionalInformation: `${USERS_MOCK.length} users`,
      }
    },
  })
}
