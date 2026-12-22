import type { TicketSearchFilters } from "@repo/models/Ticket"
import { ASSOCIATION_CNAMUS_MOCK, ASSOCIATIONS_MOCK } from "@repo/models/mock/Association"
import { expect, fn, waitFor, within } from "storybook/test"
import { preview } from "../../../../../.storybook/preview.tsx"
import { TICKET_FILTERS_CLEARED, TicketSearchHeader } from "./TicketSearchHeader.tsx"

const FILTERS_LABEL = "Filtres"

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
  title: "Ticket/TicketSearchHeader",
  component: TicketSearchHeader,
  args: {
    query: null,
    onQueryChange: fn(),
    filters: TICKET_FILTERS_CLEARED,
    onFiltersChange: fn(),
    associationFilter: {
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
    },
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
  "should search the tickets once the typing pauses",
  async ({ canvas, userEvent, args }) => {
    // Arrange - Given
    const searchBox = await canvas.findByRole("searchbox", { name: "Sujet ou association..." })

    // Act - When
    await userEvent.type(searchBox, "TPE")

    // Assert - Then
    const expected = "TPE"
    await waitFor(async () => {
      await expect(args.onQueryChange).toHaveBeenCalledWith(expected)
    })
  },
)

NoFilter.test("should lead to the form that opens a ticket", async ({ canvas }) => {
  // Arrange - Given
  const name = "Ouvrir un ticket"

  // Act - When
  const output = await canvas.findByRole("link", { name })

  // Assert - Then
  const expected = "/user/tickets/create"
  await expect(output).toHaveAttribute("href", expected)
})

const FILTER_CASES: Array<{
  filterLabel: string
  valueLabel: string
  expected: Partial<TicketSearchFilters>
}> = [
  { filterLabel: "Statut", valueLabel: "En cours", expected: { status: ["inProgress"] } },
  { filterLabel: "Priorité", valueLabel: "Haute", expected: { priority: ["high"] } },
  { filterLabel: "Catégorie", valueLabel: "Comptabilité", expected: { category: ["accounting"] } },
  {
    filterLabel: "Association",
    valueLabel: ASSOCIATION_CNAMUS_MOCK.name,
    expected: { associationIds: [ASSOCIATION_CNAMUS_MOCK.id] },
  },
]

for (const { filterLabel, valueLabel, expected } of FILTER_CASES) {
  NoFilter.test(
    `should filter the tickets by "${filterLabel}"`,
    async ({ canvasElement, userEvent, args }) => {
      // Arrange - Given
      const filter = { filterLabel, valueLabel }

      // Act - When
      await chooseFilterValue({ canvasElement, userEvent, ...filter })

      // Assert - Then
      await expect(args.onFiltersChange).toHaveBeenCalledWith({
        ...TICKET_FILTERS_CLEARED,
        ...expected,
      })
    },
  )
}

export const EveryFilter = meta.story({
  args: {
    filters: {
      status: ["open"],
      category: ["bug"],
      priority: ["high"],
      associationIds: [ASSOCIATION_CNAMUS_MOCK.id],
    },
  },
})

EveryFilter.test(
  "should clear every filter on reset",
  async ({ canvas, canvasElement, userEvent, args }) => {
    // Arrange - Given
    const body = within(canvasElement.ownerDocument.body)
    await userEvent.click(await canvas.findByRole("button", { name: FILTERS_LABEL }))

    // Act - When
    await userEvent.click(await body.findByRole("button", { name: "Réinitialiser" }))

    // Assert - Then
    const expected = TICKET_FILTERS_CLEARED
    await expect(args.onFiltersChange).toHaveBeenCalledWith(expected)
  },
)
