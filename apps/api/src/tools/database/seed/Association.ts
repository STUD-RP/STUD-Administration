import type { Association } from "@repo/models/Association"
import {
  ASSOCIATION_ADECAWEB_MOCK,
  ASSOCIATION_CNAMUS_BANK_SETTINGS_MOCK,
  ASSOCIATION_CNAMUS_MOCK,
} from "@repo/models/mock/Association"
import type { JobOutcome } from "@repo/utils/function"
import { handleJob } from "@repo/utils/function"
import type { AssociationBankSettingsSecret } from "../../../domain/Association/getAssociationBankSettingsColumns.ts"
import { getAssociationBankSettingsColumns } from "../../../domain/Association/getAssociationBankSettingsColumns.ts"
import {
  getAssociationColumns,
  getAssociationSubscriptionColumns,
} from "../../../domain/Association/getAssociationColumns.ts"
import { database } from "../database.ts"

type AssociationSeed = Omit<Association, "id"> &
  Partial<Pick<Association, "id">> &
  AssociationBankSettingsSecret

const ASSOCIATIONS_SEED = [
  {
    ...ASSOCIATION_CNAMUS_MOCK,
    logoUrl: null,
    bankAccount: ASSOCIATION_CNAMUS_BANK_SETTINGS_MOCK.bankAccount,
    sumupAccount: {
      ...ASSOCIATION_CNAMUS_BANK_SETTINGS_MOCK.sumupAccount,
      apiKey: "sup_sk_development",
    },
  },
  { ...ASSOCIATION_ADECAWEB_MOCK, logoUrl: null, bankAccount: null, sumupAccount: null },
  {
    slug: "amicale-ingenieurs-rhin",
    status: "active",
    name: "Amicale des Ingénieurs du Rhin",
    siret: null,
    address: {
      street: "12 Hauptstraße",
      zipCode: "77694",
      city: "Kehl",
      countryISO: "DE",
    },
    logoUrl: null,
    primaryColor: null,
    commissionRate: 0.045,
    defaultVatRate: 0,
    overdraftLimit: { cents: 0, currency: "EUR" },
    membershipFee: { cents: 0, currency: "EUR" },
    hostingFee: { cents: 100_00, currency: "EUR" },
    bankAccount: {
      holderName: "Amicale des Ingénieurs du Rhin",
      iban: "DE32664513460012345678",
      bic: "SOLADES1KEL",
    },
    sumupAccount: null,
  },
  {
    slug: "gutenberg",
    status: "active",
    name: "Association Gutenberg",
    siret: "81234567100000",
    address: {
      street: "5 place Gutenberg",
      zipCode: "67000",
      city: "Strasbourg",
      countryISO: "FR",
    },
    logoUrl: null,
    primaryColor: "#0F766E",
    commissionRate: 0.045,
    defaultVatRate: 0.2,
    overdraftLimit: { cents: 10_00, currency: "EUR" },
    membershipFee: { cents: 20_00, currency: "EUR" },
    hostingFee: { cents: 100_00, currency: "EUR" },
    bankAccount: {
      holderName: "Association Gutenberg",
      iban: "FR2030003023601001530864224",
      bic: "SOGEFRPP",
    },
    sumupAccount: null,
  },
  {
    slug: "bda-kleber",
    status: "active",
    name: "BDA Kléber",
    siret: "42198765100005",
    address: {
      street: "1 place Kléber",
      zipCode: "67000",
      city: "Strasbourg",
      countryISO: "FR",
    },
    logoUrl: null,
    primaryColor: "#7C3AED",
    commissionRate: 0.045,
    defaultVatRate: 0,
    overdraftLimit: { cents: 0, currency: "EUR" },
    membershipFee: { cents: 15_00, currency: "EUR" },
    hostingFee: { cents: 100_00, currency: "EUR" },
    bankAccount: {
      holderName: "Bureau des Arts Kléber",
      iban: "FR8220041010101002296296331",
      bic: "PSSTFRPPSTR",
    },
    sumupAccount: null,
  },
  {
    slug: "bde-horizon",
    status: "active",
    name: "BDE Horizon",
    siret: "39876543100000",
    address: {
      street: "24 rue du Maréchal Lefebvre",
      zipCode: "67100",
      city: "Strasbourg",
      countryISO: "FR",
    },
    logoUrl: null,
    primaryColor: "#EA580C",
    commissionRate: 0.045,
    defaultVatRate: 0.055,
    overdraftLimit: { cents: 5_00, currency: "EUR" },
    membershipFee: { cents: 25_00, currency: "EUR" },
    hostingFee: { cents: 100_00, currency: "EUR" },
    bankAccount: null,
    sumupAccount: null,
  },
  {
    slug: "bds-les-cigognes",
    status: "active",
    name: "BDS Les Cigognes",
    siret: "88012345100002",
    address: {
      street: "8 boulevard de la Victoire",
      zipCode: "67000",
      city: "Strasbourg",
      countryISO: "FR",
    },
    logoUrl: null,
    primaryColor: null,
    commissionRate: 0.045,
    defaultVatRate: 0,
    overdraftLimit: { cents: 0, currency: "EUR" },
    membershipFee: { cents: 0, currency: "EUR" },
    hostingFee: { cents: 100_00, currency: "EUR" },
    bankAccount: {
      holderName: "BDS Les Cigognes",
      iban: "FR7510278010001003061728438",
      bic: "CMCIFR2A",
    },
    sumupAccount: null,
  },
  {
    slug: "cine-club-orangerie",
    status: "active",
    name: "Ciné-club Orangerie",
    siret: null,
    address: {
      street: "2 avenue de l'Europe",
      zipCode: "67000",
      city: "Strasbourg",
      countryISO: "FR",
    },
    logoUrl: null,
    primaryColor: null,
    commissionRate: 0.045,
    defaultVatRate: 0,
    overdraftLimit: { cents: 0, currency: "EUR" },
    membershipFee: { cents: 0, currency: "EUR" },
    hostingFee: { cents: 100_00, currency: "EUR" },
    bankAccount: null,
    sumupAccount: null,
  },
  {
    slug: "club-robotique-vauban",
    status: "active",
    name: "Club Robotique Vauban",
    siret: "50123498100006",
    address: {
      street: "3 place du Quartier Blanc",
      zipCode: "67000",
      city: "Strasbourg",
      countryISO: "FR",
    },
    logoUrl: null,
    primaryColor: null,
    commissionRate: 0.045,
    defaultVatRate: 0,
    overdraftLimit: { cents: 0, currency: "EUR" },
    membershipFee: { cents: 8_50, currency: "EUR" },
    hostingFee: { cents: 100_00, currency: "EUR" },
    bankAccount: {
      holderName: "Club Robotique Vauban",
      iban: "FR1630004012341003827160545",
      bic: "BNPAFRPPXXX",
    },
    sumupAccount: null,
  },
  {
    slug: "fanfare-petite-france",
    status: "suspended",
    name: "Fanfare Petite France",
    siret: "79345612100003",
    address: {
      street: "16 rue du Bain-aux-Plantes",
      zipCode: "67000",
      city: "Strasbourg",
      countryISO: "FR",
    },
    logoUrl: null,
    primaryColor: null,
    commissionRate: 0.045,
    defaultVatRate: 0,
    overdraftLimit: { cents: 0, currency: "EUR" },
    membershipFee: { cents: 0, currency: "EUR" },
    hostingFee: { cents: 100_00, currency: "EUR" },
    bankAccount: {
      holderName: "Fanfare Petite France",
      iban: "FR2630003045671004592592652",
      bic: "SOGEFRPP",
    },
    sumupAccount: null,
  },
  {
    slug: "junior-conseil-neudorf",
    status: "active",
    name: "Junior Conseil Neudorf",
    siret: "44556677100009",
    address: {
      street: "40 route du Polygone",
      zipCode: "67100",
      city: "Strasbourg",
      countryISO: "FR",
    },
    logoUrl: null,
    primaryColor: "#1D4ED8",
    commissionRate: 0.03,
    defaultVatRate: 0.2,
    overdraftLimit: { cents: 0, currency: "EUR" },
    membershipFee: { cents: 30_00, currency: "EUR" },
    hostingFee: { cents: 100_00, currency: "EUR" },
    bankAccount: {
      holderName: "Junior Conseil Neudorf",
      iban: "FR5220041000011005358024759",
      bic: "PSSTFRPPSTR",
    },
    sumupAccount: null,
  },
  {
    slug: "alumni-ill",
    status: "active",
    name: "Les Alumni de l'Ill",
    siret: null,
    address: null,
    logoUrl: null,
    primaryColor: null,
    commissionRate: 0.045,
    defaultVatRate: 0,
    overdraftLimit: { cents: 0, currency: "EUR" },
    membershipFee: { cents: 0, currency: "EUR" },
    hostingFee: { cents: 100_00, currency: "EUR" },
    bankAccount: null,
    sumupAccount: null,
  },
] as const satisfies AssociationSeed[]

export const seedAssociation = async (): Promise<JobOutcome> => {
  return await handleJob({
    name: "Seed Association",
    handler: async () => {
      const publishedAt = new Date()
      const associations = ASSOCIATIONS_SEED.map((association: AssociationSeed) => {
        const { id, slug } = association
        return Object.assign(
          getAssociationColumns(association),
          getAssociationSubscriptionColumns(association),
          getAssociationBankSettingsColumns(association),
          { id, slug, publishedAt },
        )
      })
      await database.insertInto("Association").values(associations).execute()
      return {
        additionalInformation: `${associations.length} associations`,
      }
    },
  })
}
