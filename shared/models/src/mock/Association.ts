import type { Association, AssociationBankSettings } from "../Association.ts"

export const ASSOCIATION_CNAMUS_MOCK = {
  id: "01a1c53d-2a11-7c1e-9d4b-6f0e5b7a1c01",
  slug: "cnamus",
  status: "active",
  name: "CNAMUS",
  siret: "77567227100001",
  address: {
    street: "292 rue Saint-Martin",
    zipCode: "75003",
    city: "Paris",
    countryISO: "FR",
  },
  logoUrl: "https://cdn.studrp.example/cnamus/logo.png",
  primaryColor: "#0B5FFF",
  commissionRate: 0.045,
  defaultVatRate: 0.2,
  overdraftLimit: { cents: 0, currency: "EUR" },
  membershipFee: { cents: 11_00, currency: "EUR" },
  hostingFee: { cents: 100_00, currency: "EUR" },
} as const satisfies Association

export const ASSOCIATION_CNAMUS_BANK_SETTINGS_MOCK = {
  bankAccount: {
    holderName: "Association CNAMUS",
    iban: "FR0430004008191000765432117",
    bic: "BNPAFRPPXXX",
  },
  sumupAccount: { merchantCode: "MC7XK2PQ" },
} as const satisfies AssociationBankSettings

export const ASSOCIATION_ADECAWEB_MOCK = {
  id: "01a1c53d-2a12-7d2f-8e5c-7a1f6c8b2d02",
  slug: "adecaweb",
  status: "active",
  name: "ADECAWEB",
  siret: "53940213100004",
  address: {
    street: "4 rue Blaise Pascal",
    zipCode: "67000",
    city: "Strasbourg",
    countryISO: "FR",
  },
  logoUrl: "https://cdn.studrp.example/adecaweb/logo.png",
  primaryColor: "#E4572E",
  commissionRate: 0.045,
  defaultVatRate: 0,
  overdraftLimit: { cents: 5_00, currency: "EUR" },
  membershipFee: { cents: 15_00, currency: "EUR" },
  hostingFee: { cents: 100_00, currency: "EUR" },
} as const satisfies Association

export const ASSOCIATIONS_MOCK = [
  ASSOCIATION_CNAMUS_MOCK,
  ASSOCIATION_ADECAWEB_MOCK,
] as const satisfies Association[]
