import { CalendarDayZod } from "@repo/models/Entity"
import { ACCOUNTING_SUMMARY_MOCK } from "@repo/models/mock/AccountingEntry"
import { COMMISSION_SUMMARY_MOCK } from "@repo/models/mock/Payment"
import { expect, fn, within } from "storybook/test"
import { preview } from "../../../../../.storybook/preview.tsx"
import { AssociationSummaryUI } from "./AssociationSummaryUI.tsx"

const YEAR = 2025

const getRowsTexts = (table: HTMLElement): string[][] => {
  return within(table)
    .getAllByRole("row")
    .slice(1)
    .map((row) => {
      return within(row)
        .getAllByRole("cell")
        .map((cell) => {
          return cell.textContent.replaceAll(/\s/gu, " ")
        })
    })
}

const meta = preview.meta({
  title: "Association/AssociationSummaryUI",
  component: AssociationSummaryUI,
  args: {
    year: YEAR,
    yearMaximum: YEAR,
    onYearChange: fn(),
    commissionSummary: COMMISSION_SUMMARY_MOCK,
    isCommissionSummaryError: false,
    accountingRange: [CalendarDayZod.parse("2025-01-01"), null],
    onAccountingRangeChange: fn(),
    accountingSummary: ACCOUNTING_SUMMARY_MOCK,
    isAccountingSummaryError: false,
  },
})
export default meta

export const Summary = meta.story({})

Summary.test("should show the transactions and the commissions by month", async ({ canvas }) => {
  // Arrange - Given
  const table = await canvas.findByRole("table", { name: "Commissions par mois" })

  // Act - When
  const output = getRowsTexts(table)

  // Assert - Then
  const expected = [
    ["Janvier", "500", "4 000,00 €", "180,00 €"],
    ["Septembre", "704", "4 412,50 €", "198,56 €"],
  ]
  await expect(output).toEqual(expected)
})

Summary.test("should show the accounting totals by journal", async ({ canvas }) => {
  // Arrange - Given
  const table = await canvas.findByRole("table", { name: "Totaux par journal" })

  // Act - When
  const output = getRowsTexts(table)

  // Assert - Then
  const expected = [
    ["Achats", "12", "583,20 €"],
    ["Ventes", "1 204", "8 412,50 €"],
  ]
  await expect(output).toEqual(expected)
})

Summary.test("should go to the previous year", async ({ canvas, userEvent, args }) => {
  // Arrange - Given
  const button = await canvas.findByRole("button", { name: "Année précédente" })

  // Act - When
  await userEvent.click(button)

  // Assert - Then
  const expected = YEAR - 1
  await expect(args.onYearChange).toHaveBeenCalledWith(expected)
})

export const Empty = meta.story({
  args: {
    commissionSummary: {
      ...COMMISSION_SUMMARY_MOCK,
      paymentsCount: 0,
      paymentsTotal: { cents: 0, currency: "EUR" },
      commissions: { cents: 0, currency: "EUR" },
      hostingFeeDue: COMMISSION_SUMMARY_MOCK.hostingFee,
      byMonth: [],
    },
    accountingRange: [null, null],
    accountingSummary: { byJournal: [] },
  },
})

Empty.test("should tell that there is no transaction and no entry", async ({ canvas }) => {
  // Arrange - Given
  const names = ["Aucune transaction cette année.", "Aucune écriture sur cette période."]

  // Act - When
  const output = await Promise.all(
    names.map(async (name) => {
      return await canvas.findByRole("heading", { name })
    }),
  )

  // Assert - Then
  for (const heading of output) {
    await expect(heading).toBeVisible()
  }
})

export const Loading = meta.story({
  args: { commissionSummary: undefined, accountingSummary: undefined },
})

export const RequestError = meta.story({
  args: {
    commissionSummary: undefined,
    isCommissionSummaryError: true,
    accountingSummary: undefined,
    isAccountingSummaryError: true,
  },
})

RequestError.test("should tell that neither summary could be loaded", async ({ canvas }) => {
  // Arrange - Given
  const name = "Une erreur s'est produite, veuillez réessayer plus tard."

  // Act - When
  const output = await canvas.findAllByRole("heading", { name })

  // Assert - Then
  const expected = 2
  await expect(output).toHaveLength(expected)
})
