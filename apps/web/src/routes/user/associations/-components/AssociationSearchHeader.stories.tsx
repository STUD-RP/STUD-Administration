import type { AssociationSearchFilters } from "@repo/models/Association"
import { expect, fn, waitFor, within } from "storybook/test"
import { preview } from "../../../../../.storybook/preview.tsx"
import type { AssociationSearchHeaderProps } from "./AssociationSearchHeader.tsx"
import { AssociationSearchHeader } from "./AssociationSearchHeader.tsx"

const SEARCH_LABEL = "Nom, SIRET ou ville..."
const FILTERS_LABEL = "Filtres"
const COUNTRY_FILTER_LABEL = "Pays"
const BANK_ACCOUNT_FILTER_LABEL = "Compte bancaire"
const RESET_LABEL = "Réinitialiser"

const FILTERS_CLEARED: AssociationSearchFilters = { addressCountryISO: null, hasBankAccount: null }

const defaultProps: AssociationSearchHeaderProps = {
  query: null,
  onQueryChange: fn(),
  filters: FILTERS_CLEARED,
  onFiltersChange: fn(),
}

const openFilters = async (input: {
  canvasElement: HTMLElement
  userEvent: { click: (element: Element) => Promise<void> }
  filterLabel: string
}): Promise<HTMLElement> => {
  const { canvasElement, userEvent, filterLabel } = input
  const body = within(canvasElement.ownerDocument.body)

  await userEvent.click(await within(canvasElement).findByRole("button", { name: FILTERS_LABEL }))
  return await body.findByRole("region", { name: filterLabel })
}

const meta = preview.meta({
  title: "Association/AssociationSearchHeader",
  component: AssociationSearchHeader,
  args: {
    ...defaultProps,
  },
  decorators: [
    (Story) => {
      return (
        <div className="flex items-center gap-3">
          <Story />
        </div>
      )
    },
  ],
})
export default meta

export const NoFilter = meta.story({})

NoFilter.test(
  "should search the associations once the typing pauses",
  async ({ canvas, userEvent, args }) => {
    // Arrange - Given
    const searchBox = await canvas.findByRole("searchbox", { name: SEARCH_LABEL })

    // Act - When
    await userEvent.type(searchBox, "Strasbourg")

    // Assert - Then
    const expected = "Strasbourg"
    await waitFor(async () => {
      await expect(args.onQueryChange).toHaveBeenCalledWith(expected)
    })
  },
)

NoFilter.test(
  "should filter the associations by the country of their postal address",
  async ({ canvasElement, userEvent, args }) => {
    // Arrange - Given
    const body = within(canvasElement.ownerDocument.body)
    const filterSection = await openFilters({
      canvasElement,
      userEvent,
      filterLabel: COUNTRY_FILTER_LABEL,
    })
    await userEvent.click(await within(filterSection).findByRole("combobox"))

    // Act - When
    await userEvent.click(await body.findByRole("option", { name: "France" }))

    // Assert - Then
    const expected: AssociationSearchFilters = { addressCountryISO: ["FR"], hasBankAccount: null }
    await expect(args.onFiltersChange).toHaveBeenCalledWith(expected)
  },
)

NoFilter.test(
  "should filter the associations without a bank account",
  async ({ canvasElement, userEvent, args }) => {
    // Arrange - Given
    const filterSection = await openFilters({
      canvasElement,
      userEvent,
      filterLabel: BANK_ACCOUNT_FILTER_LABEL,
    })

    // Act - When
    await userEvent.click(
      await within(filterSection).findByRole("radio", { name: "Sans compte bancaire" }),
    )

    // Assert - Then
    const expected: AssociationSearchFilters = { addressCountryISO: null, hasBankAccount: [false] }
    await expect(args.onFiltersChange).toHaveBeenCalledWith(expected)
  },
)

export const EveryFilter = meta.story({
  args: {
    filters: { addressCountryISO: ["DE", "FR"], hasBankAccount: [true] },
  },
})

EveryFilter.test(
  "should clear the country and the bank account on reset",
  async ({ canvas, canvasElement, userEvent, args }) => {
    // Arrange - Given
    const body = within(canvasElement.ownerDocument.body)
    await userEvent.click(await canvas.findByRole("button", { name: FILTERS_LABEL }))

    // Act - When
    await userEvent.click(await body.findByRole("button", { name: RESET_LABEL }))

    // Assert - Then
    const expected = FILTERS_CLEARED
    await expect(args.onFiltersChange).toHaveBeenCalledWith(expected)
  },
)
