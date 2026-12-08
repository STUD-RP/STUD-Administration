import { CalendarDayZod } from "@repo/models/Entity"
import { expect, fn, waitFor, within } from "storybook/test"
import { preview } from "../../../.storybook/preview.tsx"
import { FilterItemCheckbox } from "./FilterItemCheckbox.tsx"
import type { SearchFilter, SearchFilterCustom, SearchFilterDateRange } from "./SearchFilters.tsx"
import { SearchFilters } from "./SearchFilters.tsx"

const FILTERS_LABEL = "Filtres"
const FILTERS_DESCRIPTION = "Affinez les résultats."
const COUNTRY_FILTER_LABEL = "Pays"
const COMPANY_FILTER_LABEL = "Société"
const IS_ACTIVE_FILTER_LABEL = "Statut"
const ACTIVE_FILTERS_LABEL = "Filtres actifs :"
const RESET_LABEL = "Réinitialiser"
const IS_ACTIVE_DEFAULT_VALUES = ["true"]

const COUNTRY_FILTER: SearchFilter = {
  id: "countryISO",
  label: COUNTRY_FILTER_LABEL,
  data: [
    { value: "FR", label: "France" },
    { value: "TW", label: "Taïwan" },
  ],
  selectedValues: [],
  onSelect: fn(),
}

const COMPANY_FILTER: SearchFilter = {
  id: "company",
  label: COMPANY_FILTER_LABEL,
  data: [{ value: "Acme Ltd", label: "Acme Ltd" }],
  selectedValues: [],
  onSelect: fn(),
}

const IS_ACTIVE_FILTER: SearchFilter = {
  id: "isActive",
  label: IS_ACTIVE_FILTER_LABEL,
  data: [
    { value: "true", label: "Actif" },
    { value: "false", label: "Inactif" },
  ],
  selectedValues: IS_ACTIVE_DEFAULT_VALUES,
  defaultValues: IS_ACTIVE_DEFAULT_VALUES,
  onSelect: fn(),
}

const ROLES_FILTER_LABEL = "Rôles"

const ROLES_FILTER: SearchFilter = {
  id: "roles",
  label: ROLES_FILTER_LABEL,
  data: [
    { value: "president", label: "Président", display: <strong>Président du bureau</strong> },
    { value: "treasurer", label: "Trésorier", display: <strong>Trésorier du bureau</strong> },
  ],
  selectedValues: [],
  onSelect: fn(),
}

const HAS_ACCOUNT_FILTER_LABEL = "Compte"

const HAS_ACCOUNT_FILTER: SearchFilter = {
  id: "hasAccount",
  label: HAS_ACCOUNT_FILTER_LABEL,
  data: [
    { value: "true", label: "Oui" },
    { value: "false", label: "Non" },
  ],
  selectedValues: [],
  isBoolean: true,
  onSelect: fn(),
}

const MEMBERSHIP_FILTER_LABEL = "Adhésion"
const MEMBERSHIP_FILTER_CHECKBOX_LABEL = "En attente de validation"

const MEMBERSHIP_FILTER: SearchFilterCustom = {
  id: "membership",
  label: MEMBERSHIP_FILTER_LABEL,
  isActive: true,
  element: (
    <FilterItemCheckbox label={MEMBERSHIP_FILTER_CHECKBOX_LABEL} checked onCheckedChange={fn()} />
  ),
  onReset: fn(),
}

const JOINED_AT_FILTER_LABEL = "Date d'adhésion"

const JOINED_AT_FILTER: SearchFilterDateRange = {
  id: "joinedAt",
  label: JOINED_AT_FILTER_LABEL,
  value: [CalendarDayZod.parse("2026-09-01"), null],
  onChange: fn(),
}

const meta = preview.meta({
  title: "Data Display/SearchFilters",
  component: SearchFilters,
  args: { filters: [COUNTRY_FILTER, COMPANY_FILTER] },
})
export default meta

export const NoActiveFilter = meta.story({})

NoActiveFilter.test("should not show the active filters tooltip", async ({ canvas }) => {
  // Arrange - Given
  const filtersButton = await canvas.findByRole("button", { name: FILTERS_LABEL })

  // Assert - Then
  await expect(filtersButton).toBeVisible()
  await expect(canvas.queryByRole("note", { name: ACTIVE_FILTERS_LABEL })).toBeNull()
})

NoActiveFilter.test(
  "should list each filter in its own open section",
  async ({ canvas, canvasElement, userEvent }) => {
    // Arrange - Given
    const filtersButton = await canvas.findByRole("button", { name: FILTERS_LABEL })

    // Act - When
    await userEvent.click(filtersButton)

    // Assert - Then
    const body = within(canvasElement.ownerDocument.body)
    const countrySection = await body.findByRole("button", { name: COUNTRY_FILTER_LABEL })
    const companySection = await body.findByRole("button", { name: COMPANY_FILTER_LABEL })
    await expect(countrySection).toHaveAttribute("aria-expanded", "true")
    await expect(companySection).toHaveAttribute("aria-expanded", "true")
  },
)

export const DefaultValuesOnly = meta.story({
  args: {
    filters: [COUNTRY_FILTER, IS_ACTIVE_FILTER],
  },
})

DefaultValuesOnly.test(
  "should signal a default filter as active while offering no reset",
  async ({ canvas, canvasElement, userEvent }) => {
    // Arrange - Given
    await expect(await canvas.findByRole("note", { name: ACTIVE_FILTERS_LABEL })).toBeVisible()

    // Act - When
    await userEvent.click(await canvas.findByRole("button", { name: FILTERS_LABEL }))
    const body = within(canvasElement.ownerDocument.body)
    await body.findByText(FILTERS_DESCRIPTION)

    // Assert - Then
    await expect(body.queryByRole("button", { name: RESET_LABEL })).toBeNull()
  },
)

export const DefaultValuesChanged = meta.story({
  args: {
    filters: [{ ...IS_ACTIVE_FILTER, selectedValues: ["false"] }],
  },
})

DefaultValuesChanged.test(
  "should offer to reset a filter that differs from its default",
  async ({ canvas, canvasElement, userEvent }) => {
    // Arrange - Given
    await expect(await canvas.findByRole("note", { name: ACTIVE_FILTERS_LABEL })).toBeVisible()

    // Act - When
    await userEvent.click(await canvas.findByRole("button", { name: FILTERS_LABEL }))
    const body = within(canvasElement.ownerDocument.body)
    await body.findByText(FILTERS_DESCRIPTION)

    // Assert - Then
    const resetButton = await body.findByRole("button", { name: RESET_LABEL })
    await expect(resetButton).toHaveTextContent(RESET_LABEL)
    await expect(resetButton).toBeEnabled()
  },
)

export const ActiveFilters = meta.story({
  args: {
    filters: [{ ...COUNTRY_FILTER, selectedValues: ["FR"] }, COMPANY_FILTER],
  },
})

ActiveFilters.test(
  "should name the active filters in a tooltip rather than counting them on the button",
  async ({ canvas, canvasElement, userEvent }) => {
    // Arrange - Given
    const filtersButton = await canvas.findByRole("button", { name: FILTERS_LABEL })
    await expect(filtersButton).not.toHaveTextContent("1")
    const tooltipTrigger = await canvas.findByRole("note", { name: ACTIVE_FILTERS_LABEL })

    // Act - When
    await userEvent.hover(tooltipTrigger)

    // Assert - Then
    const tooltip = await waitFor(() => {
      const tooltipContent = canvasElement.ownerDocument.body.querySelector(
        '[data-slot="tooltip-content"]',
      )
      if (tooltipContent == null) {
        throw new Error("The tooltip is not open.")
      }
      return tooltipContent
    })
    await expect(tooltip).toHaveTextContent(COUNTRY_FILTER_LABEL)
    await expect(tooltip).not.toHaveTextContent(COMPANY_FILTER_LABEL)
  },
)

export const SelectedValuesNoLongerOffered = meta.story({
  args: {
    filters: [{ ...COUNTRY_FILTER, selectedValues: ["DE", "IT"] }],
  },
})

SelectedValuesNoLongerOffered.test(
  "should not mark a filter as fully selected when none of the offered values are selected",
  async ({ canvas, canvasElement, userEvent }) => {
    // Arrange - Given
    await userEvent.click(await canvas.findByRole("button", { name: FILTERS_LABEL }))
    const body = within(canvasElement.ownerDocument.body)

    // Act - When
    const selectAllCheckbox = await body.findByRole("checkbox", {
      name: `Tout sélectionner - ${COUNTRY_FILTER_LABEL}`,
    })

    // Assert - Then
    await expect(selectAllCheckbox).not.toBeChecked()
  },
)

export const AllValuesSelected = meta.story({
  args: {
    filters: [{ ...COUNTRY_FILTER, selectedValues: ["FR", "TW"] }],
  },
})

AllValuesSelected.test(
  "should mark a filter as fully selected when every offered value is selected",
  async ({ canvas, canvasElement, userEvent }) => {
    // Arrange - Given
    await userEvent.click(await canvas.findByRole("button", { name: FILTERS_LABEL }))
    const body = within(canvasElement.ownerDocument.body)

    // Act - When
    const selectAllCheckbox = await body.findByRole("checkbox", {
      name: `Tout sélectionner - ${COUNTRY_FILTER_LABEL}`,
    })

    // Assert - Then
    await expect(selectAllCheckbox).toBeChecked()
  },
)

export const ResetToDefaultValues = meta.story({
  args: {
    filters: [{ ...COUNTRY_FILTER, selectedValues: ["FR"], onSelect: fn() }, IS_ACTIVE_FILTER],
  },
})

ResetToDefaultValues.test(
  "should restore each filter to its default rather than clearing them all",
  async ({ canvas, canvasElement, userEvent, args }) => {
    // Arrange - Given
    await userEvent.click(await canvas.findByRole("button", { name: FILTERS_LABEL }))
    const body = within(canvasElement.ownerDocument.body)
    await body.findByText(FILTERS_DESCRIPTION)
    const [countryFilter, isActiveFilter] = args.filters

    // Act - When
    await userEvent.click(await body.findByRole("button", { name: RESET_LABEL }))

    // Assert - Then
    await expect(countryFilter?.onSelect).toHaveBeenCalledWith([])
    await expect(isActiveFilter?.onSelect).not.toHaveBeenCalled()
  },
)

export const ResetSeveralFiltersAtOnce = meta.story({
  args: {
    filters: [
      { ...COUNTRY_FILTER, selectedValues: ["FR"], onSelect: fn() },
      { ...IS_ACTIVE_FILTER, selectedValues: ["false"], onSelect: fn() },
    ],
    onReset: fn(),
  },
})

ResetSeveralFiltersAtOnce.test(
  "should restore every filter in a single reset",
  async ({ canvas, canvasElement, userEvent, args }) => {
    // Arrange - Given
    await userEvent.click(await canvas.findByRole("button", { name: FILTERS_LABEL }))
    const body = within(canvasElement.ownerDocument.body)
    await body.findByText(FILTERS_DESCRIPTION)

    // Act - When
    await userEvent.click(await body.findByRole("button", { name: RESET_LABEL }))

    // Assert - Then
    await expect(args.onReset).toHaveBeenCalledWith({
      countryISO: [],
      isActive: IS_ACTIVE_DEFAULT_VALUES,
    })
  },
)

export const FilterValuesWithDisplay = meta.story({
  args: {
    filters: [ROLES_FILTER],
  },
})

FilterValuesWithDisplay.test(
  "should offer a filter value through its own display",
  async ({ canvas, canvasElement, userEvent }) => {
    // Arrange - Given
    await userEvent.click(await canvas.findByRole("button", { name: FILTERS_LABEL }))
    const body = within(canvasElement.ownerDocument.body)

    // Act - When
    await userEvent.click(await body.findByRole("combobox"))

    // Assert - Then
    await expect(await body.findByRole("option", { name: /Président/iu })).toHaveTextContent(
      "Président du bureau",
    )
    await expect(await body.findByRole("option", { name: /Trésorier/iu })).toHaveTextContent(
      "Trésorier du bureau",
    )
  },
)

export const BooleanFilter = meta.story({
  args: {
    filters: [{ ...HAS_ACCOUNT_FILTER, onSelect: fn() }],
  },
})

BooleanFilter.test(
  "should pick a boolean value through the Tous / Oui / Non buttons",
  async ({ canvas, canvasElement, userEvent, args }) => {
    // Arrange - Given
    await userEvent.click(await canvas.findByRole("button", { name: FILTERS_LABEL }))
    const body = within(canvasElement.ownerDocument.body)
    const choices = await body.findByRole("radiogroup", { name: HAS_ACCOUNT_FILTER_LABEL })

    // Act - When
    await userEvent.click(await within(choices).findByRole("radio", { name: "Non" }))

    // Assert - Then
    await expect(args.filters[0]?.onSelect).toHaveBeenCalledWith(["false"])
    await expect(body.queryByRole("combobox")).toBeNull()
  },
)

export const ActiveCustomFilter = meta.story({
  args: {
    filters: [],
    customFilters: [{ ...MEMBERSHIP_FILTER, onReset: fn() }],
  },
})

ActiveCustomFilter.test(
  "should name an active custom filter and reset it",
  async ({ canvas, canvasElement, userEvent, args }) => {
    // Arrange - Given
    await expect(await canvas.findByRole("note", { name: ACTIVE_FILTERS_LABEL })).toBeVisible()
    await userEvent.click(await canvas.findByRole("button", { name: FILTERS_LABEL }))
    const body = within(canvasElement.ownerDocument.body)
    await expect(
      await body.findByRole("checkbox", { name: MEMBERSHIP_FILTER_CHECKBOX_LABEL }),
    ).toBeChecked()

    // Act - When
    await userEvent.click(await body.findByRole("button", { name: RESET_LABEL }))

    // Assert - Then
    await expect(args.customFilters?.[0]?.onReset).toHaveBeenCalled()
  },
)

export const ActiveDateRangeFilter = meta.story({
  args: {
    filters: [],
    dateRangeFilters: [{ ...JOINED_AT_FILTER, onChange: fn() }],
  },
})

ActiveDateRangeFilter.test(
  "should name an active date range filter and clear it on reset",
  async ({ canvas, canvasElement, userEvent, args }) => {
    // Arrange - Given
    await expect(await canvas.findByRole("note", { name: ACTIVE_FILTERS_LABEL })).toBeVisible()
    await userEvent.click(await canvas.findByRole("button", { name: FILTERS_LABEL }))
    const body = within(canvasElement.ownerDocument.body)
    const dateRangeSection = await body.findByRole("button", { name: JOINED_AT_FILTER_LABEL })
    await waitFor(async () => {
      await expect(dateRangeSection).toBeVisible()
    })

    // Act - When
    await userEvent.click(await body.findByRole("button", { name: RESET_LABEL }))

    // Assert - Then
    const expected = [null, null]
    await expect(args.dateRangeFilters?.[0]?.onChange).toHaveBeenCalledWith(expected)
  },
)
