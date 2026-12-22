import type { UserSearchItem } from "@repo/models/AuthUser"
import type { PaginationInformation } from "@repo/models/Entity"
import { PAGINATION_PER_PAGE_DEFAULT, SORT_DIRECTION_DEFAULT } from "@repo/models/Entity"
import {
  USER_SEARCH_ITEM_CAMILLE_MOCK,
  USER_SEARCH_ITEM_LUCAS_MOCK,
  USER_SEARCH_ITEM_THEO_MOCK,
  USER_SEARCH_ITEMS_MOCK,
} from "@repo/models/mock/AuthUser"
import { expect, fn, waitFor, within } from "storybook/test"
import { preview } from "../../../../../.storybook/preview.tsx"
import type { UserSearchUIProps } from "./UserSearchUI.tsx"
import { UserSearchUI } from "./UserSearchUI.tsx"

const PREFERENCES_KEY = "user.search.preferences"

const CREATE_LABEL = "Créer un utilisateur"
const COLUMNS_LABEL = "Colonnes"
const SUPER_ADMINISTRATOR_LABEL = "Super administrateur"
const ASSOCIATION_ADMINISTRATOR_LABEL = "Administrateur d'association"
const ASSOCIATIONS_ALL_LABEL = "Toutes les associations"
const LAST_CONNECTION_LABEL = "Dernière connexion"
const SORT_ASCENDING_LABEL = "Trier par ordre croissant"
const GROUP_EMPTY_LABEL = "Aucun"

const SMALL_SCREEN_MAX_WIDTH = 640

const USERS: UserSearchItem[] = [...USER_SEARCH_ITEMS_MOCK]
const USERS_OF_AN_ASSOCIATION: UserSearchItem[] = [
  USER_SEARCH_ITEM_CAMILLE_MOCK,
  USER_SEARCH_ITEM_LUCAS_MOCK,
]

const getPaginationInformation = (users: UserSearchItem[]): PaginationInformation => {
  return {
    page: 1,
    totalItems: users.length,
    itemsPerPage: PAGINATION_PER_PAGE_DEFAULT,
    itemsLength: users.length,
  }
}

const defaultProps: UserSearchUIProps = {
  items: USERS,
  authenticatedUser: USER_SEARCH_ITEM_THEO_MOCK,
  paginationInformation: getPaginationInformation(USERS),
  isLoading: false,
  isError: false,
  query: null,
  hasActiveFilters: false,
  onFiltersReset: fn(),
  sortBy: "displayName",
  sortDirection: SORT_DIRECTION_DEFAULT,
  onSortChange: fn(),
  groupBy: null,
  onGroupByChange: fn(),
  goToPage: fn(),
}

const findUserRow = async (
  canvasElement: HTMLElement,
  user: UserSearchItem,
): Promise<HTMLElement> => {
  return await within(canvasElement).findByRole("row", { name: new RegExp(user.displayName, "u") })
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
  title: "User/UserSearchUI",
  component: UserSearchUI,
  args: {
    ...defaultProps,
  },
  decorators: [
    (Story) => {
      return (
        <div className="flex h-144 w-screen flex-col">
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

export const SuperAdministrator = meta.story({})

SuperAdministrator.test(
  "should show the default columns, without the language and the time zone",
  async ({ canvasElement }) => {
    // Arrange - Given
    await findUserRow(canvasElement, USER_SEARCH_ITEM_THEO_MOCK)

    // Act - When
    const output = getColumnHeaderLabels(canvasElement)

    // Assert - Then
    const expected = ["Nom", "E-mail", "Rôle", "Associations", "Créé le", LAST_CONNECTION_LABEL]
    await expect(output).toEqual(expected)
  },
)

SuperAdministrator.test("should link to the creation of a user", async ({ canvas }) => {
  // Arrange - Given
  const expected = "/user/users/create"

  // Act - When
  const output = await canvas.findByRole("link", { name: CREATE_LABEL })

  // Assert - Then
  await expect(output).toHaveAttribute("href", expected)
})

SuperAdministrator.test("should show the role of each user", async ({ canvasElement }) => {
  // Arrange - Given
  const superAdministratorRow = await findUserRow(canvasElement, USER_SEARCH_ITEM_THEO_MOCK)
  const associationAdministratorRow = await findUserRow(
    canvasElement,
    USER_SEARCH_ITEM_CAMILLE_MOCK,
  )

  // Act - When
  const output = await Promise.all([
    within(superAdministratorRow).findByText(SUPER_ADMINISTRATOR_LABEL),
    within(associationAdministratorRow).findByText(ASSOCIATION_ADMINISTRATOR_LABEL),
  ])

  // Assert - Then
  for (const roleBadge of output) {
    await expect(roleBadge).toBeVisible()
  }
})

SuperAdministrator.test(
  "should show that a super administrator manages every association",
  async ({ canvasElement }) => {
    // Arrange - Given
    const userRow = await findUserRow(canvasElement, USER_SEARCH_ITEM_THEO_MOCK)

    // Act - When
    const output = await within(userRow).findByText(ASSOCIATIONS_ALL_LABEL)

    // Assert - Then
    await expect(output).toBeVisible()
  },
)

SuperAdministrator.test(
  "should show each association of an association administrator on its own",
  async ({ canvasElement }) => {
    // Arrange - Given
    const userRow = within(await findUserRow(canvasElement, USER_SEARCH_ITEM_CAMILLE_MOCK))

    // Act - When
    const output = await Promise.all(
      USER_SEARCH_ITEM_CAMILLE_MOCK.associations.map(async (association) => {
        return await userRow.findByText(association.name)
      }),
    )

    // Assert - Then
    const expected = USER_SEARCH_ITEM_CAMILLE_MOCK.associations.length
    await expect(output).toHaveLength(expected)
    for (const associationBadge of output) {
      await expect(associationBadge).toBeVisible()
    }
  },
)

SuperAdministrator.test(
  "should tell when and from which device a user last connected",
  async ({ canvasElement }) => {
    // Arrange - Given
    const userRow = within(await findUserRow(canvasElement, USER_SEARCH_ITEM_THEO_MOCK))

    // Act - When
    const output = await userRow.findByText(/8 déc\. 2026 à 12:59/u)

    // Assert - Then
    await expect(output).toBeVisible()
    await expect(await userRow.findByRole("img", { name: "Linux" })).toBeVisible()
    await expect(await userRow.findByRole("img", { name: "Firefox" })).toBeVisible()
  },
)

SuperAdministrator.test(
  "should leave the last connection of a user who never connected empty",
  async ({ canvasElement }) => {
    // Arrange - Given
    const userRow = await findUserRow(canvasElement, USER_SEARCH_ITEM_LUCAS_MOCK)
    const lastConnectionCell = within(userRow).getAllByRole("cell").at(-1)

    // Act - When
    const output = lastConnectionCell?.textContent

    // Assert - Then
    const expected = ""
    await expect(output).toBe(expected)
    await expect(within(userRow).queryByRole("img")).toBeNull()
  },
)

SuperAdministrator.test(
  "should sort by a column from its menu",
  async ({ canvas, canvasElement, userEvent, args }) => {
    // Arrange - Given
    await userEvent.click(await canvas.findByRole("button", { name: "E-mail" }))
    const body = within(canvasElement.ownerDocument.body)
    const sortItem = await body.findByRole("menuitemradio", { name: SORT_ASCENDING_LABEL })

    // Act - When
    await userEvent.click(sortItem)

    // Assert - Then
    const expected = { sortBy: "email", sortDirection: SORT_DIRECTION_DEFAULT }
    await expect(args.onSortChange).toHaveBeenCalledWith(expected)
  },
)

SuperAdministrator.test(
  "should sort by the last connection from its menu",
  async ({ canvas, canvasElement, userEvent, args }) => {
    // Arrange - Given
    await userEvent.click(await canvas.findByRole("button", { name: LAST_CONNECTION_LABEL }))
    const body = within(canvasElement.ownerDocument.body)
    const sortItem = await body.findByRole("menuitemradio", { name: SORT_ASCENDING_LABEL })

    // Act - When
    await userEvent.click(sortItem)

    // Assert - Then
    const expected = { sortBy: "lastConnection", sortDirection: SORT_DIRECTION_DEFAULT }
    await expect(args.onSortChange).toHaveBeenCalledWith(expected)
  },
)

export const AssociationAdministrator = meta.story({
  args: {
    items: USERS_OF_AN_ASSOCIATION,
    authenticatedUser: USER_SEARCH_ITEM_CAMILLE_MOCK,
    paginationInformation: getPaginationInformation(USERS_OF_AN_ASSOCIATION),
  },
})

AssociationAdministrator.test(
  "should offer no creation of a user to an association administrator",
  async ({ canvas, canvasElement }) => {
    // Arrange - Given
    await findUserRow(canvasElement, USER_SEARCH_ITEM_LUCAS_MOCK)

    // Act - When
    const output = canvas.queryByRole("link", { name: CREATE_LABEL })

    // Assert - Then
    const expected = null
    await expect(output).toBe(expected)
  },
)

export const Mobile = meta.story({
  args: {
    paginationInformation: {
      page: 2,
      totalItems: PAGINATION_PER_PAGE_DEFAULT * 100,
      itemsPerPage: PAGINATION_PER_PAGE_DEFAULT,
      itemsLength: PAGINATION_PER_PAGE_DEFAULT,
    },
  },
  globals: {
    viewport: { value: "mobile1", isRotated: false },
  },
})

Mobile.test(
  "should keep the pagination and the creation side by side on a small screen",
  async ({ canvas }) => {
    // Arrange - Given
    const previousPage = await canvas.findByRole("button", { name: "Page précédente" })
    const nextPage = await canvas.findByRole("button", { name: "Page suivante" })
    const create = await canvas.findByRole("link", { name: CREATE_LABEL })

    await waitFor(async () => {
      await expect(window.innerWidth).toBeLessThan(SMALL_SCREEN_MAX_WIDTH)
    })

    // Act - When
    const output = [previousPage, nextPage, create].flatMap((element) => {
      const { left, right } = element.getBoundingClientRect()
      return [left, right]
    })

    // Assert - Then
    const expected = output.toSorted((a, b) => {
      return a - b
    })
    await expect(output).toEqual(expected)
    await expect(Math.max(...output)).toBeLessThanOrEqual(window.innerWidth)
  },
)

export const GroupedByRole = meta.story({
  args: { groupBy: "role" },
})

GroupedByRole.test(
  "should head each role with its label and its number of users",
  async ({ canvas }) => {
    // Arrange - Given
    const roleLabels = [SUPER_ADMINISTRATOR_LABEL, ASSOCIATION_ADMINISTRATOR_LABEL]

    // Act - When
    const output = await Promise.all(
      roleLabels.map(async (roleLabel) => {
        const groupRow = await canvas.findByRole("row", { name: new RegExp(roleLabel, "u") })
        return groupRow.textContent
      }),
    )

    // Assert - Then
    const expected = [`${SUPER_ADMINISTRATOR_LABEL}2`, `${ASSOCIATION_ADMINISTRATOR_LABEL}3`]
    await expect(output).toEqual(expected)
  },
)

export const GroupedByAssociations = meta.story({
  args: { groupBy: "associations" },
})

GroupedByAssociations.test(
  "should head each set of associations with its names and its number of users",
  async ({ canvas }) => {
    // Arrange - Given
    const groupRowName = / \d$/u

    // Act - When
    const groupRows = await canvas.findAllByRole("row", { name: groupRowName })
    const output = groupRows.map((groupRow) => {
      return groupRow.textContent
    })

    // Assert - Then
    const expected = [
      `${ASSOCIATIONS_ALL_LABEL}2`,
      "ADECAWEB, CNAMUS1",
      "CNAMUS1",
      `${GROUP_EMPTY_LABEL}1`,
    ]
    await expect(output).toEqual(expected)
  },
)

export const Loading = meta.story({
  args: { items: [], paginationInformation: getPaginationInformation([]), isLoading: true },
})

Loading.test("should show placeholder rows while the users load", async ({ canvas }) => {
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

RequestError.test("should tell that the users could not be loaded", async ({ canvas }) => {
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

Empty.test("should tell that there is no user", async ({ canvas }) => {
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
  "should tell that no user matches the filters and offer to reset them",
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

export const EmptyQuery = meta.story({
  args: { items: [], paginationInformation: getPaginationInformation([]), query: "zzz" },
})

EmptyQuery.test("should tell that no user matches the search", async ({ canvas }) => {
  // Arrange - Given
  const name = 'Aucun résultat pour "zzz".'

  // Act - When
  const output = await canvas.findByRole("heading", { name })

  // Assert - Then
  await expect(output).toBeVisible()
  await expect(canvas.queryByRole("button", { name: "Réinitialiser les filtres" })).toBeNull()
})

export const EmptyPageAfterLastOne = meta.story({
  args: {
    items: [],
    paginationInformation: { ...getPaginationInformation(USERS), page: 2, itemsLength: 0 },
  },
})

EmptyPageAfterLastOne.test(
  "should not claim that there is no user on a page after the last one",
  async ({ canvas }) => {
    // Arrange - Given
    const name = "Cette page ne contient aucun résultat."

    // Act - When
    const output = await canvas.findByRole("heading", { name })

    // Assert - Then
    await expect(output).toBeVisible()
    await expect(canvas.queryByRole("heading", { name: "Aucune donnée disponible." })).toBeNull()
  },
)
