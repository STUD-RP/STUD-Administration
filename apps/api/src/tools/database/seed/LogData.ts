import { USER_THEO_MOCK } from "@repo/models/mock/AuthUser"
import type { JobOutcome } from "@repo/utils/function"
import { handleJob } from "@repo/utils/function"
import { database } from "../database.ts"

export const seedLogData = async (): Promise<JobOutcome> => {
  return await handleJob({
    name: "Seed LogData",
    handler: async () => {
      const [associations, users] = await Promise.all([
        database.selectFrom("Association").select("Association.id").execute(),
        database.selectFrom("User").select(["User.id", "User.createdAt"]).execute(),
      ])
      const logData = [
        ...associations.map((association) => {
          return {
            table: "Association" as const,
            entityId: association.id,
            action: "create" as const,
            modifiedBy: USER_THEO_MOCK.id,
          }
        }),
        ...users.map((user) => {
          return {
            table: "User" as const,
            entityId: user.id,
            action: "create" as const,
            modifiedBy: USER_THEO_MOCK.id,
            modifiedAt: user.createdAt,
          }
        }),
      ]
      await database.insertInto("LogData").values(logData).execute()
      return {
        additionalInformation: `${logData.length} history rows`,
      }
    },
  })
}
