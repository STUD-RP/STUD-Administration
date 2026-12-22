import type { Association } from "../Association.ts"

export const ASSOCIATION_CNAMUS_MOCK = {
  id: "01a1c53d-2a11-7c1e-9d4b-6f0e5b7a1c01",
  name: "CNAMUS",
  siret: "77567227100001",
  address: {
    street: "292 rue Saint-Martin",
    zipCode: "75003",
    city: "Paris",
    countryISO: "FR",
  },
  bankAccount: {
    holderName: "Association CNAMUS",
    iban: "FR0430004008191000765432117",
    bic: "BNPAFRPPXXX",
  },
} as const satisfies Association

export const ASSOCIATION_ADECAWEB_MOCK = {
  id: "01a1c53d-2a12-7d2f-8e5c-7a1f6c8b2d02",
  name: "ADECAWEB",
  siret: "53940213100004",
  address: {
    street: "4 rue Blaise Pascal",
    zipCode: "67000",
    city: "Strasbourg",
    countryISO: "FR",
  },
  bankAccount: null,
} as const satisfies Association

export const ASSOCIATIONS_MOCK = [
  ASSOCIATION_CNAMUS_MOCK,
  ASSOCIATION_ADECAWEB_MOCK,
] as const satisfies Association[]
