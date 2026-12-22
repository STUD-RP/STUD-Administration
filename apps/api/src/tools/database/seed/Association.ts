import type { Association } from "@repo/models/Association"
import { ASSOCIATIONS_MOCK } from "@repo/models/mock/Association"
import type { JobOutcome } from "@repo/utils/function"
import { handleJob } from "@repo/utils/function"
import { getAssociationColumns } from "../../../domain/Association/getAssociationColumns.ts"
import { database } from "../database.ts"

type AssociationGenerated = Omit<Association, "id">

const ASSOCIATIONS_GENERATED = [
  {
    name: "Amicale des Ingénieurs du Rhin",
    siret: null,
    address: {
      street: "12 Hauptstraße",
      zipCode: "77694",
      city: "Kehl",
      countryISO: "DE",
    },
    bankAccount: {
      holderName: "Amicale des Ingénieurs du Rhin",
      iban: "DE32664513460012345678",
      bic: "SOLADES1KEL",
    },
  },
  {
    name: "Association Gutenberg",
    siret: "81234567100000",
    address: {
      street: "5 place Gutenberg",
      zipCode: "67000",
      city: "Strasbourg",
      countryISO: "FR",
    },
    bankAccount: {
      holderName: "Association Gutenberg",
      iban: "FR2030003023601001530864224",
      bic: "SOGEFRPP",
    },
  },
  {
    name: "BDA Kléber",
    siret: "42198765100005",
    address: {
      street: "1 place Kléber",
      zipCode: "67000",
      city: "Strasbourg",
      countryISO: "FR",
    },
    bankAccount: {
      holderName: "Bureau des Arts Kléber",
      iban: "FR8220041010101002296296331",
      bic: "PSSTFRPPSTR",
    },
  },
  {
    name: "BDE Horizon",
    siret: "39876543100000",
    address: {
      street: "24 rue du Maréchal Lefebvre",
      zipCode: "67100",
      city: "Strasbourg",
      countryISO: "FR",
    },
    bankAccount: null,
  },
  {
    name: "BDS Les Cigognes",
    siret: "88012345100002",
    address: {
      street: "8 boulevard de la Victoire",
      zipCode: "67000",
      city: "Strasbourg",
      countryISO: "FR",
    },
    bankAccount: {
      holderName: "BDS Les Cigognes",
      iban: "FR7510278010001003061728438",
      bic: "CMCIFR2A",
    },
  },
  {
    name: "Ciné-club Orangerie",
    siret: null,
    address: {
      street: "2 avenue de l'Europe",
      zipCode: "67000",
      city: "Strasbourg",
      countryISO: "FR",
    },
    bankAccount: null,
  },
  {
    name: "Club Robotique Vauban",
    siret: "50123498100006",
    address: {
      street: "3 place du Quartier Blanc",
      zipCode: "67000",
      city: "Strasbourg",
      countryISO: "FR",
    },
    bankAccount: {
      holderName: "Club Robotique Vauban",
      iban: "FR1630004012341003827160545",
      bic: "BNPAFRPPXXX",
    },
  },
  {
    name: "Fanfare Petite France",
    siret: "79345612100003",
    address: {
      street: "16 rue du Bain-aux-Plantes",
      zipCode: "67000",
      city: "Strasbourg",
      countryISO: "FR",
    },
    bankAccount: {
      holderName: "Fanfare Petite France",
      iban: "FR2630003045671004592592652",
      bic: "SOGEFRPP",
    },
  },
  {
    name: "Junior Conseil Neudorf",
    siret: "44556677100009",
    address: {
      street: "40 route du Polygone",
      zipCode: "67100",
      city: "Strasbourg",
      countryISO: "FR",
    },
    bankAccount: {
      holderName: "Junior Conseil Neudorf",
      iban: "FR5220041000011005358024759",
      bic: "PSSTFRPPSTR",
    },
  },
  {
    name: "Les Alumni de l'Ill",
    siret: null,
    address: null,
    bankAccount: null,
  },
] as const satisfies AssociationGenerated[]

export const seedAssociation = async (): Promise<JobOutcome> => {
  return await handleJob({
    name: "Seed Association",
    handler: async () => {
      const associations = [...ASSOCIATIONS_MOCK, ...ASSOCIATIONS_GENERATED].map((association) => {
        return getAssociationColumns(association)
      })
      await database.insertInto("Association").values(associations).execute()
      return {
        additionalInformation: `${associations.length} associations`,
      }
    },
  })
}
