import type { Association } from "@repo/models/Association"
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

const ASSOCIATIONS: Association[] = [...ASSOCIATIONS_MOCK]
const FILTERS_CLEARED: UserSearchFilters = { role: null, associationIds: null }
const CREATED_AT_RANGE_CLEARED: CalendarDayRange = [null, null]

const defaultProps: UserSearchHeaderProps = {
  query: null,
  onQueryChange: fn(),
  filters: FILTERS_CLEARED,
  onFiltersChange: fn(),
  createdAtRange: CREATED_AT_RANGE_CLEARED,
  onCreatedAtRangeChange: fn(),
  associations: ASSOCIATIONS,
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
