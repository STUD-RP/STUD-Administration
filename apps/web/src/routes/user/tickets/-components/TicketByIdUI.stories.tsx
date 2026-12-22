import { PAGINATION_PER_PAGE_DEFAULT } from "@repo/models/Entity"
import { USER_SEARCH_ITEM_LUCAS_MOCK, USER_THEO_MOCK } from "@repo/models/mock/AuthUser"
import {
  TICKET_AUTHOR_CAMILLE_MOCK,
  TICKET_AUTHOR_THEO_MOCK,
  TICKET_PAYMENT_MOCK,
} from "@repo/models/mock/Ticket"
import { expect, fn, waitFor, within } from "storybook/test"
import { preview } from "../../../../../.storybook/preview.tsx"
import { TicketByIdUI } from "./TicketByIdUI.tsx"

const STATUS_LABEL = "Statut"
const ANSWER_LABEL = /Votre réponse/u
const SEND_LABEL = "Envoyer"

const ANSWER = "Le TPE fonctionne à nouveau."

const meta = preview.meta({
  title: "Ticket/TicketByIdUI",
  component: TicketByIdUI,
  args: {
    ticket: TICKET_PAYMENT_MOCK,
    authenticatedUser: USER_THEO_MOCK,
    onAnswer: fn(async () => {
      return true
    }),
    isStatusUpdating: false,
    onStatusChange: fn(),
    currentTab: "general",
    onTabChange: fn(),
    history: {
      entityTable: "Ticket",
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
})
export default meta

export const SuperAdministrator = meta.story({})

SuperAdministrator.test(
  "should show the messages from the oldest to the latest, with their author",
  async ({ canvas }) => {
    // Arrange - Given
    const thread = await canvas.findByRole("list", { name: "Conversation" })

    // Act - When
    const output = within(thread)
      .getAllByRole("listitem")
      .map((message) => {
        return message.textContent
      })

    // Assert - Then
    const expected = [
      "Membre du bureau, depuis une autre application",
      TICKET_AUTHOR_THEO_MOCK.user.displayName,
      TICKET_AUTHOR_CAMILLE_MOCK.user.displayName,
    ]
    await expect(output).toHaveLength(expected.length)
    for (const [index, author] of expected.entries()) {
      await expect(output[index]).toContain(author)
    }
  },
)

SuperAdministrator.test(
  "should tell in words which messages come from the support",
  async ({ canvas }) => {
    // Arrange - Given
    const thread = await canvas.findByRole("list", { name: "Conversation" })

    // Act - When
    const output = within(thread).getAllByText("Support")

    // Assert - Then
    const expected = 1
    await expect(output).toHaveLength(expected)
  },
)

SuperAdministrator.test(
  "should let a super administrator change the status",
  async ({ canvas, canvasElement, userEvent, args }) => {
    // Arrange - Given
    const body = within(canvasElement.ownerDocument.body)
    await userEvent.click(await canvas.findByLabelText(STATUS_LABEL))

    // Act - When
    await userEvent.click(await body.findByRole("option", { name: "Résolu" }))

    // Assert - Then
    const expected = "resolved"
    await expect(args.onStatusChange).toHaveBeenCalledWith(expected)
  },
)

SuperAdministrator.test(
  "should send the answer, then empty the field",
  async ({ canvas, userEvent, args }) => {
    // Arrange - Given
    const answerField = await canvas.findByLabelText(ANSWER_LABEL)
    await userEvent.type(answerField, ANSWER)

    // Act - When
    await userEvent.click(await canvas.findByRole("button", { name: SEND_LABEL }))

    // Assert - Then
    const expected = { body: ANSWER }
    await expect(args.onAnswer).toHaveBeenCalledWith(expected)
    await waitFor(async () => {
      await expect(answerField).toHaveValue("")
    })
    await expect(canvas.queryByRole("alert")).toBeNull()
  },
)

SuperAdministrator.test("should refuse a blank answer", async ({ canvas, userEvent, args }) => {
  // Arrange - Given
  await userEvent.type(await canvas.findByLabelText(ANSWER_LABEL), "   ")

  // Act - When
  await userEvent.click(await canvas.findByRole("button", { name: SEND_LABEL }))

  // Assert - Then
  const expected = "Votre réponse est obligatoire."
  await expect(await canvas.findByRole("alert")).toHaveTextContent(expected)
  await expect(args.onAnswer).not.toHaveBeenCalled()
})

export const AnswerNotSent = meta.story({
  args: {
    onAnswer: fn(async () => {
      return false
    }),
  },
})

AnswerNotSent.test(
  "should keep the typed answer when it could not be sent",
  async ({ canvas, userEvent, args }) => {
    // Arrange - Given
    const answerField = await canvas.findByLabelText(ANSWER_LABEL)
    await userEvent.type(answerField, ANSWER)

    // Act - When
    await userEvent.click(await canvas.findByRole("button", { name: SEND_LABEL }))

    // Assert - Then
    const expected = ANSWER
    await waitFor(async () => {
      await expect(args.onAnswer).toHaveBeenCalled()
    })
    await expect(answerField).toHaveValue(expected)
  },
)

export const AssociationAdministrator = meta.story({
  args: { authenticatedUser: USER_SEARCH_ITEM_LUCAS_MOCK },
})

AssociationAdministrator.test(
  "should show the status to an association administrator, who answers but cannot change it",
  async ({ canvas }) => {
    // Arrange - Given
    const text = "En cours"

    // Act - When
    const output = await canvas.findByText(text)

    // Assert - Then
    await expect(output).toBeVisible()
    await expect(canvas.queryByRole("combobox")).toBeNull()
    await expect(await canvas.findByLabelText(ANSWER_LABEL)).toBeVisible()
  },
)
