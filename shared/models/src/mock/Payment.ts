import type { CommissionSummary } from "../Payment.ts"

export const COMMISSION_SUMMARY_MOCK = {
  paymentsCount: 1204,
  paymentsTotal: { cents: 8412_50, currency: "EUR" },
  commissions: { cents: 378_56, currency: "EUR" },
  hostingFee: { cents: 100_00, currency: "EUR" },
  hostingFeeDue: { cents: 0, currency: "EUR" },
  byMonth: [
    {
      month: 1,
      paymentsCount: 500,
      paymentsTotal: { cents: 4000_00, currency: "EUR" },
      commissions: { cents: 180_00, currency: "EUR" },
    },
    {
      month: 9,
      paymentsCount: 704,
      paymentsTotal: { cents: 4412_50, currency: "EUR" },
      commissions: { cents: 198_56, currency: "EUR" },
    },
  ],
} as const satisfies CommissionSummary
