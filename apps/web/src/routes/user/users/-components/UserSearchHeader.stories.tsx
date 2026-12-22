import type { UserSearchFilters } from "@repo/models/AuthUser"
import type { CalendarDayRange } from "@repo/models/Entity"
import { CalendarDayZod } from "@repo/models/Entity"
import { ASSOCIATION_CNAMUS_MOCK, ASSOCIATIONS_MOCK } from "@repo/models/mock/Association"
import { expect, fn, waitFor, within } from "storybook/test"
import { preview } from "../../../../../.storybook/preview.tsx"
import type { UserSearchHeaderProps } from "./UserSearchHeader.tsx"
import { UserSearchHeader } from "./UserSearchHeader.tsx"

const SEARCH_LABEL = "Rechercher..."
const FILTERS_LABEL = "Filtres"
const ROLE_FILTER_LABEL = "Rôle"
const ASSOCIATION_FILTER_LABEL = "Associations"
const RESET_LABEL = "Réinitialiser"

const ASSOCIATION_FILTER: UserSearchHeaderProps["associationFilter"] = {
  items: ASSOCIATIONS_MOCK.map((association) => {
    return { id: association.id, name: association.name }
  }),
  search: {
    value: "",
    onChange: fn(),
    isLoading: false,
    isError: false,
    hasMore: false,
    isLoadingMore: false,
    onLoadMore: fn(),
  },
  onOpenChange: fn(),
}
const FILTERS_CLEARED: UserSearchFilters = { role: null, associationIds: null }
const CREATED_AT_RANGE_CLEARED: CalendarDayRange = [null, null]

const defaultProps: UserSearchHeaderProps = {
  query: null,
  onQueryChange: fn(),
  filters: FILTERS_CLEARED,
  onFiltersChange: fn(),
  createdAtRange: CREATED_AT_RANGE_CLEARED,
  onCreatedAtRangeChange: fn(),
  associationFilter: ASSOCIATION_FILTER,
}

const chooseFilterValue = async (input: {
  canvasElement: HTMLElement
  userEvent: { click: (element: Element) => Promise<void> }
  filterLabel: string
  valueLabel: string
}): Promise<void> => {
  const { canvasElement, userEvent, filterLabel, valueLabel } = input
  const body = within(canvasElement.ownerDocument.body)

  await userEvent.click(await within(canvasElement).findByRole("button", { name: FILTERS_LABEL }))
  const filterSection = await body.findByRole("region", { name: filterLabel })
  await userEvent.click(await within(filterSection).findByRole("combobox"))
  await userEvent.click(await body.findByRole("option", { name: valueLabel }))
}

const meta = preview.meta({
  title: "User/UserSearchHeader",
  component: UserSearchHeader,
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
  "should search the users once the typing pauses",
  async ({ canvas, userEvent, args }) => {
    // Arrange - Given
    const searchBox = await canvas.findByRole("searchbox", { name: SEARCH_LABEL })

    // Act - When
    await userEvent.type(searchBox, "camille")

    // Assert - Then
    const expected = "camille"
    await waitFor(async () => {
      await expect(args.onQueryChange).toHaveBeenCalledWith(expected)
    })
  },
)

NoFilter.test("should filter the users by a role", async ({ canvasElement, userEvent, args }) => {
  // Arrange - Given
  const valueLabel = "Super administrateur"

  // Act - When
  await chooseFilterValue({ canvasElement, userEvent, filterLabel: ROLE_FILTER_LABEL, valueLabel })

  // Assert - Then
  const expected: UserSearchFilters = { role: ["superAdministrator"], associationIds: null }
  await expect(args.onFiltersChange).toHaveBeenCalledWith(expected)
})

NoFilter.test(
  "should filter the users by an association",
  async ({ canvasElement, userEvent, args }) => {
    // Arrange - Given
    const valueLabel = ASSOCIATION_CNAMUS_MOCK.name

    // Act - When
    await chooseFilterValue({
      canvasElement,
      userEvent,
      filterLabel: ASSOCIATION_FILTER_LABEL,
      valueLabel,
    })

    // Assert - Then
    const expected: UserSearchFilters = { role: null, associationIds: [ASSOCIATION_CNAMUS_MOCK.id] }
    await expect(args.onFiltersChange).toHaveBeenCalledWith(expected)
  },
)

NoFilter.test(
  "should search the associations to filter the users by",
  async ({ canvasElement, userEvent, args }) => {
    // Arrange - Given
    const body = within(canvasElement.ownerDocument.body)
    await userEvent.click(await within(canvasElement).findByRole("button", { name: FILTERS_LABEL }))
    const filterSection = await body.findByRole("region", { name: ASSOCIATION_FILTER_LABEL })
    await userEvent.click(await within(filterSection).findByRole("combobox"))
    await body.findByRole("listbox")

    // Act - When
    await userEvent.paste("CNAM")

    // Assert - Then
    const expected = "CNAM"
    await expect(args.associationFilter.search.onChange).toHaveBeenLastCalledWith(expected)
    await expect(args.associationFilter.onOpenChange).toHaveBeenCalledWith(true)
  },
)

NoFilter.test(
  "should not offer to select every association, as only part of them is loaded",
  async ({ canvasElement, userEvent }) => {
    // Arrange - Given
    const body = within(canvasElement.ownerDocument.body)

    // Act - When
    await userEvent.click(await within(canvasElement).findByRole("button", { name: FILTERS_LABEL }))
    await body.findByRole("region", { name: ASSOCIATION_FILTER_LABEL })

    // Assert - Then
    await expect(
      body.getByRole("checkbox", { name: `Tout sélectionner - ${ROLE_FILTER_LABEL}` }),
    ).toBeInTheDocument()
    const output = body.queryByRole("checkbox", {
      name: `Tout sélectionner - ${ASSOCIATION_FILTER_LABEL}`,
    })
    const expected = null
    await expect(output).toBe(expected)
  },
)

export const EveryFilter = meta.story({
  args: {
    filters: { role: ["associationAdministrator"], associationIds: [ASSOCIATION_CNAMUS_MOCK.id] },
    createdAtRange: [CalendarDayZod.parse("2026-01-01"), CalendarDayZod.parse("2026-06-30")],
  },
})

EveryFilter.test(
  "should clear the role, the association and the creation date on reset",
  async ({ canvas, canvasElement, userEvent, args }) => {
    // Arrange - Given
    const body = within(canvasElement.ownerDocument.body)
    await userEvent.click(await canvas.findByRole("button", { name: FILTERS_LABEL }))

    // Act - When
    await userEvent.click(await body.findByRole("button", { name: RESET_LABEL }))

    // Assert - Then
    const expected = FILTERS_CLEARED
    await expect(args.onFiltersChange).toHaveBeenCalledWith(expected)
    await expect(args.onCreatedAtRangeChange).toHaveBeenCalledWith(CREATED_AT_RANGE_CLEARED)
  },
)
