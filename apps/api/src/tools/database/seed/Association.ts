import { ASSOCIATIONS_MOCK } from "@repo/models/mock/Association"
import { handleJob } from "@repo/utils/function"
import { database } from "../database.ts"

const ASSOCIATION_NAMES_GENERATED = [
  "Amicale des Ingénieurs du Rhin",
  "Association Gutenberg",
  "BDA Kléber",
  "BDE Horizon",
  "BDS Les Cigognes",
  "Ciné-club Orangerie",
  "Club Robotique Vauban",
  "Fanfare Petite France",
  "Junior Conseil Neudorf",
  "Les Alumni de l'Ill",
] as const

export const seedAssociation = async (): Promise<void> => {
  await handleJob({
    name: "Seed Association",
    handler: async () => {
      const associations = [
        ...structuredClone(ASSOCIATIONS_MOCK),
        ...ASSOCIATION_NAMES_GENERATED.map((name) => {
          return { name }
        }),
      ]
      await database.insertInto("Association").values(associations).execute()
      return {
        additionalInformation: `${associations.length} associations`,
      }
    },
  })
}
