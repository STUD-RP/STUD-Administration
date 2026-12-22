import type { AssociationSearchFilters } from "@repo/models/Association"
import { expect, fn, waitFor, within } from "storybook/test"
import { preview } from "../../../../../.storybook/preview.tsx"
import type { AssociationSearchHeaderProps } from "./AssociationSearchHeader.tsx"
import { AssociationSearchHeader } from "./AssociationSearchHeader.tsx"

const SEARCH_LABEL = "Nom, SIRET ou ville..."
const FILTERS_LABEL = "Filtres"
const STATUS_FILTER_LABEL = "Statut"
const COUNTRY_FILTER_LABEL = "Pays"
const BANK_ACCOUNT_FILTER_LABEL = "Compte bancaire"
const RESET_LABEL = "Réinitialiser"
const CREATE_LABEL = "Ajouter une association"

const FILTERS_CLEARED: AssociationSearchFilters = {
  status: null,
  addressCountryISO: null,
  hasBankAccount: null,
}

const defaultProps: AssociationSearchHeaderProps = {
  query: null,
  onQueryChange: fn(),
  filters: FILTERS_CLEARED,
  onFiltersChange: fn(),
  authenticatedUser: { role: "superAdministrator" },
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
    const expected: AssociationSearchFilters = { ...FILTERS_CLEARED, addressCountryISO: ["FR"] }
    await expect(args.onFiltersChange).toHaveBeenCalledWith(expected)
  },
)

NoFilter.test(
  "should filter the suspended associations",
  async ({ canvasElement, userEvent, args }) => {
    // Arrange - Given
    const body = within(canvasElement.ownerDocument.body)
    const filterSection = await openFilters({
      canvasElement,
      userEvent,
      filterLabel: STATUS_FILTER_LABEL,
    })
    await userEvent.click(await within(filterSection).findByRole("combobox"))

    // Act - When
    await userEvent.click(await body.findByRole("option", { name: "Suspendue" }))

    // Assert - Then
    const expected: AssociationSearchFilters = { ...FILTERS_CLEARED, status: ["suspended"] }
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
    const expected: AssociationSearchFilters = { ...FILTERS_CLEARED, hasBankAccount: [false] }
    await expect(args.onFiltersChange).toHaveBeenCalledWith(expected)
  },
)

export const EveryFilter = meta.story({
  args: {
    filters: { status: ["active"], addressCountryISO: ["DE", "FR"], hasBankAccount: [true] },
  },
})

EveryFilter.test(
  "should clear every filter on reset",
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

export const SuperAdministrator = meta.story({
  args: { authenticatedUser: { role: "superAdministrator" } },
})

SuperAdministrator.test("should link to the page creating an association", async ({ canvas }) => {
  // Arrange - Given
  const createLink = await canvas.findByRole("link", { name: CREATE_LABEL })

  // Act - When
  const output = createLink

  // Assert - Then
  const expected = "/user/associations/create"
  await expect(output).toHaveAttribute("href", expected)
})

export const AssociationAdministrator = meta.story({
  args: { authenticatedUser: { role: "associationAdministrator" } },
})

AssociationAdministrator.test("should not offer to create an association", async ({ canvas }) => {
  // Arrange - Given
  await canvas.findByRole("searchbox", { name: SEARCH_LABEL })

  // Act - When
  const output = canvas.queryByRole("link", { name: CREATE_LABEL })

  // Assert - Then
  await expect(output).not.toBeInTheDocument()
})

AssociationAdministrator.test(
  "should not offer to filter by bank account",
  async ({ canvasElement, userEvent }) => {
    // Arrange - Given
    const body = within(canvasElement.ownerDocument.body)
    await openFilters({ canvasElement, userEvent, filterLabel: STATUS_FILTER_LABEL })

    // Act - When
    const output = body.queryByRole("region", { name: BANK_ACCOUNT_FILTER_LABEL })

    // Assert - Then
    await expect(output).not.toBeInTheDocument()
  },
)
