import { PAGINATION_PER_PAGE_DEFAULT } from "@repo/models/Entity"
import {
  ASSOCIATION_CNAMUS_BANK_SETTINGS_MOCK,
  ASSOCIATION_CNAMUS_MOCK,
} from "@repo/models/mock/Association"
import { ACCOUNTING_SUMMARY_MOCK } from "@repo/models/mock/AccountingEntry"
import { COMMISSION_SUMMARY_MOCK } from "@repo/models/mock/Payment"
import { USER_SEARCH_ITEM_LUCAS_MOCK, USER_THEO_MOCK } from "@repo/models/mock/AuthUser"
import { expect, fn } from "storybook/test"
import { preview } from "../../../../../.storybook/preview.tsx"
import { AssociationByIdUI } from "./AssociationByIdUI.tsx"

const BANK_SETTINGS_LABEL = "Banque"

const onSave = fn(async () => {
  return true
})

const meta = preview.meta({
  title: "Association/AssociationByIdUI",
  component: AssociationByIdUI,
  args: {
    association: ASSOCIATION_CNAMUS_MOCK,
    conflict: null,
    onSave,
    onSubscriptionSave: onSave,
    bankSettings: ASSOCIATION_CNAMUS_BANK_SETTINGS_MOCK,
    isBankSettingsError: false,
    onBankSettingsSave: onSave,
    authenticatedUser: USER_THEO_MOCK,
    currentTab: "bankSettings",
    onTabChange: fn(),
    summary: {
      year: 2025,
      yearMaximum: 2025,
      onYearChange: fn(),
      commissionSummary: COMMISSION_SUMMARY_MOCK,
      isCommissionSummaryError: false,
      accountingRange: [null, null],
      onAccountingRangeChange: fn(),
      accountingSummary: ACCOUNTING_SUMMARY_MOCK,
      isAccountingSummaryError: false,
    },
    history: {
      entityTable: "Association",
      items: [],
      paginationInformation: {
        page: 1,
        totalItems: 0,
        itemsPerPage: PAGINATION_PER_PAGE_DEFAULT,
        itemsLength: 0,
      },
      isLoading: false,
      isError: false,
      query: null,
      onQueryChange: fn(),
      filters: { table: null, action: null, field: null, modifiedBy: null },
      onFiltersChange: fn(),
      filterValues: { tables: [], fields: [], modifiedBy: [] },
      modifiedAtRange: [null, null],
      onModifiedAtRangeChange: fn(),
      hasActiveFilters: false,
      onFiltersReset: fn(),
      sortBy: "modifiedAt",
      sortDirection: "desc",
      onSortChange: fn(),
      groupBy: null,
      onGroupByChange: fn(),
      goToPage: fn(),
    },
  },
})
export default meta

export const SuperAdministrator = meta.story({})

SuperAdministrator.test(
  "should show the bank settings to a super administrator",
  async ({ canvas }) => {
    // Arrange - Given
    const name = BANK_SETTINGS_LABEL

    // Act - When
    const output = await canvas.findByRole("tabpanel", { name })

    // Assert - Then
    await expect(output).toBeVisible()
  },
)

export const BankSettingsLoading = meta.story({ args: { bankSettings: undefined } })

BankSettingsLoading.test("should tell that the bank settings are loading", async ({ canvas }) => {
  // Arrange - Given
  const name = "Chargement..."

  // Act - When
  const output = await canvas.findByRole("status", { name })

  // Assert - Then
  await expect(output).toBeVisible()
})

export const BankSettingsError = meta.story({
  args: { bankSettings: undefined, isBankSettingsError: true },
})

BankSettingsError.test(
  "should tell that the bank settings could not be loaded",
  async ({ canvas }) => {
    // Arrange - Given
    const name = "Une erreur s'est produite, veuillez réessayer plus tard."

    // Act - When
    const output = await canvas.findByRole("heading", { name })

    // Assert - Then
    await expect(output).toBeVisible()
  },
)

export const AssociationAdministrator = meta.story({
  args: { authenticatedUser: USER_SEARCH_ITEM_LUCAS_MOCK, bankSettings: undefined },
})

AssociationAdministrator.test(
  "should show the general information instead of the bank settings to an association administrator",
  async ({ canvas }) => {
    // Arrange - Given
    const name = "Général"

    // Act - When
    const output = await canvas.findByRole("tabpanel", { name })

    // Assert - Then
    await expect(output).toBeVisible()
    await expect(canvas.queryByRole("tab", { name: BANK_SETTINGS_LABEL })).toBeNull()
  },
)

export const SubscriptionForAssociationAdministrator = meta.story({
  args: { authenticatedUser: USER_SEARCH_ITEM_LUCAS_MOCK, currentTab: "subscription" },
})

SubscriptionForAssociationAdministrator.test(
  "should show the subscription to an association administrator, who cannot edit it",
  async ({ canvas }) => {
    // Arrange - Given
    const text = "Seul un super administrateur modifie l'abonnement."

    // Act - When
    const output = await canvas.findByText(text)

    // Assert - Then
    await expect(output).toBeVisible()
    await expect(canvas.queryByRole("button", { name: "Enregistrer" })).toBeNull()
  },
)

export const SummaryForAssociationAdministrator = meta.story({
  args: { authenticatedUser: USER_SEARCH_ITEM_LUCAS_MOCK, currentTab: "summary" },
})

SummaryForAssociationAdministrator.test(
  "should show the summary to an association administrator",
  async ({ canvas }) => {
    // Arrange - Given
    const name = "Récapitulatif"

    // Act - When
    const output = await canvas.findByRole("tabpanel", { name })

    // Assert - Then
    await expect(output).toBeVisible()
  },
)
