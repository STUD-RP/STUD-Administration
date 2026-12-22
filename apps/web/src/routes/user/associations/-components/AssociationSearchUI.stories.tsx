import type { Association } from "@repo/models/Association"
import type { PaginationInformation } from "@repo/models/Entity"
import { PAGINATION_PER_PAGE_DEFAULT, SORT_DIRECTION_DEFAULT } from "@repo/models/Entity"
import {
  ASSOCIATION_ADECAWEB_MOCK,
  ASSOCIATION_CNAMUS_MOCK,
  ASSOCIATIONS_MOCK,
} from "@repo/models/mock/Association"
import { expect, fn, within } from "storybook/test"
import { preview } from "../../../../../.storybook/preview.tsx"
import type { AssociationSearchUIProps } from "./AssociationSearchUI.tsx"
import { AssociationSearchUI } from "./AssociationSearchUI.tsx"

const PREFERENCES_KEY = "association.search.preferences"

const CREATE_LABEL = "Ajouter une association"
const COLUMNS_LABEL = "Colonnes"
const GROUP_EMPTY_LABEL = "Aucun"

const ASSOCIATION_UNCONFIGURED: Association = {
  ...ASSOCIATION_ADECAWEB_MOCK,
  id: "01a1c53d-2a13-7e3a-9f6d-8b2a7d9c3e03",
  slug: "bde-horizon",
  status: "suspended",
  name: "BDE Horizon",
  siret: null,
  address: null,
  logoUrl: null,
  primaryColor: null,
}

const ASSOCIATIONS: Association[] = [...ASSOCIATIONS_MOCK, ASSOCIATION_UNCONFIGURED]

const getPaginationInformation = (associations: Association[]): PaginationInformation => {
  return {
    page: 1,
    totalItems: associations.length,
    itemsPerPage: PAGINATION_PER_PAGE_DEFAULT,
    itemsLength: associations.length,
  }
}

const defaultProps: AssociationSearchUIProps = {
  items: ASSOCIATIONS,
  authenticatedUser: { role: "superAdministrator" },
  paginationInformation: getPaginationInformation(ASSOCIATIONS),
  isLoading: false,
  isError: false,
  query: null,
  hasActiveFilters: false,
  onFiltersReset: fn(),
  sortBy: "name",
  sortDirection: SORT_DIRECTION_DEFAULT,
  onSortChange: fn(),
  groupBy: null,
  onGroupByChange: fn(),
  goToPage: fn(),
}

const findAssociationRow = async (
  canvasElement: HTMLElement,
  association: Association,
): Promise<HTMLElement> => {
  return await within(canvasElement).findByRole("row", {
    name: new RegExp(association.name, "u"),
  })
}

const getColumnHeaderLabels = (canvasElement: HTMLElement): string[] => {
  return within(canvasElement)
    .getAllByRole("columnheader")
    .flatMap((columnHeader) => {
      const label = columnHeader.textContent
      return label === COLUMNS_LABEL || label === "" ? [] : [label]
    })
}

const meta = preview.meta({
  title: "Association/AssociationSearchUI",
  component: AssociationSearchUI,
  args: {
    ...defaultProps,
  },
  decorators: [
    (Story) => {
      return (
        <div className="flex h-144 flex-col">
          <Story />
        </div>
      )
    },
  ],
  beforeEach: () => {
    window.localStorage.removeItem(PREFERENCES_KEY)
    return () => {
      window.localStorage.removeItem(PREFERENCES_KEY)
    }
  },
})
export default meta

export const Associations = meta.story({})

Associations.test(
  "should show the default columns, without the city already part of the postal address nor the secondary details",
  async ({ canvasElement }) => {
    // Arrange - Given
    await findAssociationRow(canvasElement, ASSOCIATION_CNAMUS_MOCK)

    // Act - When
    const output = getColumnHeaderLabels(canvasElement)

    // Assert - Then
    const expected = [
      "Nom",
      "Statut",
      "SIRET",
      "Adresse postale",
      "Pays",
      "Cotisation annuelle",
      "Commission",
    ]
    await expect(output).toEqual(expected)
  },
)

Associations.test("should link to the page creating an association", async ({ canvas }) => {
  // Arrange - Given
  const name = CREATE_LABEL

  // Act - When
  const output = await canvas.findByRole("link", { name })

  // Assert - Then
  const expected = "/user/associations/create"
  await expect(output).toHaveAttribute("href", expected)
})

Associations.test("should link each name to its association", async ({ canvas }) => {
  // Arrange - Given
  const nameLink = await canvas.findByRole("link", { name: ASSOCIATION_CNAMUS_MOCK.name })

  // Act - When
  const output = nameLink.getAttribute("href")

  // Assert - Then
  const expected = `/user/associations/${ASSOCIATION_CNAMUS_MOCK.id}`
  await expect(output).toBe(expected)
})

Associations.test(
  "should show the settings of an association the way the rest of the app does",
  async ({ canvasElement }) => {
    // Arrange - Given
    const associationRow = await findAssociationRow(canvasElement, ASSOCIATION_CNAMUS_MOCK)

    // Act - When
    const output = await Promise.all(
      [
        "Active",
        "775 672 271 00001",
        "292 rue Saint-Martin, 75003 Paris",
        "France",
        "11,00 €",
        "4,5 %",
      ].map(async (text) => {
        return await within(associationRow).findByText(text)
      }),
    )

    // Assert - Then
    for (const cell of output) {
      await expect(cell).toBeVisible()
    }
  },
)

export const AssociationAdministrator = meta.story({
  args: { authenticatedUser: { role: "associationAdministrator" } },
})

AssociationAdministrator.test(
  "should not offer to create an association",
  async ({ canvas, canvasElement }) => {
    // Arrange - Given
    await findAssociationRow(canvasElement, ASSOCIATION_CNAMUS_MOCK)

    // Act - When
    const output = canvas.queryByRole("link", { name: CREATE_LABEL })

    // Assert - Then
    await expect(output).not.toBeInTheDocument()
  },
)

export const GroupedByCountry = meta.story({
  args: { groupBy: "addressCountryISO" },
})

GroupedByCountry.test(
  "should head each country with its name and its number of associations",
  async ({ canvas }) => {
    // Arrange - Given
    const groupLabels = ["France", GROUP_EMPTY_LABEL]

    // Act - When
    const output = await Promise.all(
      groupLabels.map(async (groupLabel) => {
        const groupRow = await canvas.findByRole("row", {
          name: new RegExp(`${groupLabel}\\s*\\d+$`, "u"),
        })
        return groupRow.textContent
      }),
    )

    // Assert - Then
    const expected = ["France2", `${GROUP_EMPTY_LABEL}1`]
    await expect(output).toEqual(expected)
  },
)

export const Loading = meta.story({
  args: { items: [], paginationInformation: getPaginationInformation([]), isLoading: true },
})

Loading.test("should show placeholder rows while the associations load", async ({ canvas }) => {
  // Arrange - Given
  const headerRowsCount = 1

  // Act - When
  const output = await canvas.findAllByRole("row")

  // Assert - Then
  await expect(output.length).toBeGreaterThan(headerRowsCount)
  await expect(canvas.queryByRole("heading")).toBeNull()
})

export const RequestError = meta.story({
  args: { items: [], paginationInformation: getPaginationInformation([]), isError: true },
})

RequestError.test("should tell that the associations could not be loaded", async ({ canvas }) => {
  // Arrange - Given
  const name = "Une erreur s'est produite, veuillez réessayer plus tard."

  // Act - When
  const output = await canvas.findByRole("heading", { name })

  // Assert - Then
  await expect(output).toBeVisible()
})

export const Empty = meta.story({
  args: { items: [], paginationInformation: getPaginationInformation([]) },
})

Empty.test("should tell that there is no association", async ({ canvas }) => {
  // Arrange - Given
  const name = "Aucune donnée disponible."

  // Act - When
  const output = await canvas.findByRole("heading", { name })

  // Assert - Then
  await expect(output).toBeVisible()
})

export const EmptyFiltered = meta.story({
  args: {
    items: [],
    paginationInformation: getPaginationInformation([]),
    hasActiveFilters: true,
  },
})

EmptyFiltered.test(
  "should tell that no association matches the filters and offer to reset them",
  async ({ canvas, userEvent, args }) => {
    // Arrange - Given
    const name = "Aucun résultat ne correspond à ces filtres."
    await expect(await canvas.findByRole("heading", { name })).toBeVisible()

    // Act - When
    await userEvent.click(await canvas.findByRole("button", { name: "Réinitialiser les filtres" }))

    // Assert - Then
    await expect(args.onFiltersReset).toHaveBeenCalled()
  },
)
