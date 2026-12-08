import type { Association } from "../Association.ts"

export const ASSOCIATION_CNAMUS_MOCK = {
  id: "01a1c53d-2a11-7c1e-9d4b-6f0e5b7a1c01",
  name: "CNAMUS",
} as const satisfies Association

export const ASSOCIATION_ADECAWEB_MOCK = {
  id: "01a1c53d-2a12-7d2f-8e5c-7a1f6c8b2d02",
  name: "ADECAWEB",
} as const satisfies Association

export const ASSOCIATIONS_MOCK = [
  ASSOCIATION_CNAMUS_MOCK,
  ASSOCIATION_ADECAWEB_MOCK,
] as const satisfies Association[]
