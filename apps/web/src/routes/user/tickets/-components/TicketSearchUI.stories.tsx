import type { PaginationInformation } from "@repo/models/Entity"
import { PAGINATION_PER_PAGE_DEFAULT, SORT_DIRECTION_DEFAULT } from "@repo/models/Entity"
import { TICKET_ACCESS_MOCK, TICKET_PAYMENT_MOCK, TICKETS_MOCK } from "@repo/models/mock/Ticket"
import type { Ticket } from "@repo/models/Ticket"
import { expect, fn, within } from "storybook/test"
import { preview } from "../../../../../.storybook/preview.tsx"
import { TicketSearchUI } from "./TicketSearchUI.tsx"

const PREFERENCES_KEY = "ticket.search.preferences"

const COLUMNS_LABEL = "Colonnes"

const getPaginationInformation = (tickets: Ticket[]): PaginationInformation => {
  return {
    page: 1,
    totalItems: tickets.length,
    itemsPerPage: PAGINATION_PER_PAGE_DEFAULT,
    itemsLength: tickets.length,
  }
}

const findTicketRow = async (canvasElement: HTMLElement, ticket: Ticket): Promise<HTMLElement> => {
  return await within(canvasElement).findByRole("row", { name: new RegExp(ticket.subject, "u") })
}

const meta = preview.meta({
  title: "Ticket/TicketSearchUI",
  component: TicketSearchUI,
  args: {
    items: TICKETS_MOCK,
    paginationInformation: getPaginationInformation(TICKETS_MOCK),
    isLoading: false,
    isError: false,
    query: null,
    hasActiveFilters: false,
    onFiltersReset: fn(),
    sortBy: "lastMessageAt",
    sortDirection: "desc",
    onSortChange: fn(),
    groupBy: null,
    onGroupByChange: fn(),
    goToPage: fn(),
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

export const Tickets = meta.story({})

Tickets.test(
  "should show the default columns, without who opened the ticket nor when",
  async ({ canvasElement }) => {
    // Arrange - Given
    await findTicketRow(canvasElement, TICKET_PAYMENT_MOCK)

    // Act - When
    const output = within(canvasElement)
      .getAllByRole("columnheader")
      .flatMap((columnHeader) => {
        const label = columnHeader.textContent
        return label === COLUMNS_LABEL || label === "" ? [] : [label]
      })

    // Assert - Then
    const expected = ["Sujet", "Association", "Statut", "Priorité", "Catégorie", "Dernier message"]
    await expect(output).toEqual(expected)
  },
)

Tickets.test("should lead to the form that opens a ticket", async ({ canvas }) => {
  // Arrange - Given
  const name = "Ouvrir un ticket"

  // Act - When
  const output = await canvas.findByRole("link", { name })

  // Assert - Then
  const expected = "/user/tickets/create"
  await expect(output).toHaveAttribute("href", expected)
})

Tickets.test("should link each subject to its ticket", async ({ canvas }) => {
  // Arrange - Given
  const name = TICKET_PAYMENT_MOCK.subject

  // Act - When
  const output = await canvas.findByRole("link", { name })

  // Assert - Then
  const expected = `/user/tickets/${TICKET_PAYMENT_MOCK.id}`
  await expect(output).toHaveAttribute("href", expected)
})

Tickets.test(
  "should show the status, the priority and the category of a ticket in words",
  async ({ canvasElement }) => {
    // Arrange - Given
    const ticketRow = await findTicketRow(canvasElement, TICKET_ACCESS_MOCK)

    // Act - When
    const output = await Promise.all(
      [TICKET_ACCESS_MOCK.association.name, "En attente de l'association", "Normale", "Accès"].map(
        async (text) => {
          return await within(ticketRow).findByText(text)
        },
      ),
    )

    // Assert - Then
    for (const cell of output) {
      await expect(cell).toBeVisible()
    }
  },
)

Tickets.test(
  "should sort by the priority from its menu",
  async ({ canvas, canvasElement, userEvent, args }) => {
    // Arrange - Given
    await userEvent.click(await canvas.findByRole("button", { name: "Priorité" }))
    const body = within(canvasElement.ownerDocument.body)
    const sortItem = await body.findByRole("menuitemradio", { name: "Trier par ordre croissant" })

    // Act - When
    await userEvent.click(sortItem)

    // Assert - Then
    const expected = { sortBy: "priority", sortDirection: SORT_DIRECTION_DEFAULT }
    await expect(args.onSortChange).toHaveBeenCalledWith(expected)
  },
)

export const Empty = meta.story({
  args: { items: [], paginationInformation: getPaginationInformation([]) },
})

Empty.test("should tell that there is no ticket", async ({ canvas }) => {
  // Arrange - Given
  const name = "Aucune donnée disponible."

  // Act - When
  const output = await canvas.findByRole("heading", { name })

  // Assert - Then
  await expect(output).toBeVisible()
})

export const RequestError = meta.story({
  args: { items: [], paginationInformation: getPaginationInformation([]), isError: true },
})

RequestError.test("should tell that the tickets could not be loaded", async ({ canvas }) => {
  // Arrange - Given
  const name = "Une erreur s'est produite, veuillez réessayer plus tard."

  // Act - When
  const output = await canvas.findByRole("heading", { name })

  // Assert - Then
  await expect(output).toBeVisible()
})
