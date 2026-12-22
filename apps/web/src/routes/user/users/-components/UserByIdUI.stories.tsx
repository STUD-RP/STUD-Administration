import { PAGINATION_PER_PAGE_DEFAULT } from "@repo/models/Entity"
import {
  USER_SEARCH_ITEM_CAMILLE_MOCK,
  USER_SEARCH_ITEM_LUCAS_MOCK,
  USER_THEO_MOCK,
} from "@repo/models/mock/AuthUser"
import { expect, fn } from "storybook/test"
import { preview } from "../../../../../.storybook/preview.tsx"
import { UserByIdUI } from "./UserByIdUI.tsx"

const HISTORY_LABEL = "Historique"

const { id, displayName, email, role, associations } = USER_SEARCH_ITEM_CAMILLE_MOCK

const meta = preview.meta({
  title: "User/UserByIdUI",
  component: UserByIdUI,
  args: {
    user: { id, displayName, email, role, associations: [...associations] },
    associationSearch: {
      items: [],
      search: {
        value: "",
        onChange: fn(),
        isLoading: false,
        isError: false,
        hasMore: false,
        isLoadingMore: false,
        onLoadMore: fn(),
      },
    },
    authenticatedUser: USER_THEO_MOCK,
    onUpdate: fn(async () => {
      return true
    }),
    currentTab: "history",
    onTabChange: fn(),
    history: {
      entityTable: "User",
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
  decorators: [
    (Story) => {
      return (
        <div className="flex h-144 flex-col">
          <Story />
        </div>
      )
    },
  ],
})
export default meta

export const History = meta.story({})

History.test("should show the history of the user to a super administrator", async ({ canvas }) => {
  // Arrange - Given
  const name = HISTORY_LABEL

  // Act - When
  const output = await canvas.findByRole("tabpanel", { name })

  // Assert - Then
  await expect(output).toBeVisible()
})

export const HistoryForAssociationAdministrator = meta.story({
  args: { authenticatedUser: USER_SEARCH_ITEM_LUCAS_MOCK },
})

HistoryForAssociationAdministrator.test(
  "should show the general information instead of the history to an association administrator",
  async ({ canvas }) => {
    // Arrange - Given
    const name = "Général"

    // Act - When
    const output = await canvas.findByRole("tabpanel", { name })

    // Assert - Then
    await expect(output).toBeVisible()
    await expect(canvas.queryByRole("tab", { name: HISTORY_LABEL })).toBeNull()
  },
)
