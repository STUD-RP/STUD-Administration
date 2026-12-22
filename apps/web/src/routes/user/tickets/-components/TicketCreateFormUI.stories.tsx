import { ASSOCIATION_CNAMUS_MOCK, ASSOCIATIONS_MOCK } from "@repo/models/mock/Association"
import { TICKET_PRIORITY_DEFAULT, TICKET_SUBJECT_MAX_LENGTH } from "@repo/models/Ticket"
import type { UserEventObject } from "storybook/test"
import { expect, fn, waitFor, within } from "storybook/test"
import { preview } from "../../../../../.storybook/preview.tsx"
import { TicketCreateFormUI } from "./TicketCreateFormUI.tsx"

const ASSOCIATION_LABEL = /Association/u
const CATEGORY_LABEL = /Catégorie/u
const PRIORITY_LABEL = /Priorité/u
const SUBJECT_LABEL = /Sujet/u
const MESSAGE_LABEL = /Message/u
const CREATE_LABEL = "Ouvrir le ticket"

const SUBJECT = "Le TPE refuse les paiements"
const MESSAGE = "Depuis ce matin, le TPE affiche une erreur."

interface ChooseOptionInput {
  canvasElement: HTMLElement
  userEvent: Pick<UserEventObject, "click">
  label: RegExp
  option: string
}

const chooseOption = async (input: ChooseOptionInput): Promise<void> => {
  const { canvasElement, userEvent, label, option } = input
  await userEvent.click(await within(canvasElement).findByLabelText(label))
  const body = within(canvasElement.ownerDocument.body)
  await userEvent.click(await body.findByRole("option", { name: option }))
}

const meta = preview.meta({
  title: "Ticket/TicketCreateFormUI",
  component: TicketCreateFormUI,
  args: {
    associationOnly: null,
    associationSearch: {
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
    },
    onCreate: fn(async () => {}),
  },
})
export default meta

export const SeveralAssociations = meta.story({})

SeveralAssociations.test(
  "should open a ticket for the chosen association",
  async ({ canvas, canvasElement, userEvent, args }) => {
    // Arrange - Given
    await chooseOption({
      canvasElement,
      userEvent,
      label: ASSOCIATION_LABEL,
      option: ASSOCIATION_CNAMUS_MOCK.name,
    })
    await chooseOption({ canvasElement, userEvent, label: CATEGORY_LABEL, option: "Paiement" })
    await chooseOption({ canvasElement, userEvent, label: PRIORITY_LABEL, option: "Haute" })
    await userEvent.type(await canvas.findByLabelText(SUBJECT_LABEL), SUBJECT)
    await userEvent.type(await canvas.findByLabelText(MESSAGE_LABEL), MESSAGE)

    // Act - When
    await userEvent.click(await canvas.findByRole("button", { name: CREATE_LABEL }))

    // Assert - Then
    const expected = {
      associationId: ASSOCIATION_CNAMUS_MOCK.id,
      category: "payment",
      priority: "high",
      subject: SUBJECT,
      message: MESSAGE,
    }
    await expect(args.onCreate).toHaveBeenCalledWith(expected)
  },
)

SeveralAssociations.test(
  "should show the errors and focus the first invalid field when opening an empty ticket",
  async ({ canvas, userEvent, args }) => {
    // Arrange - Given
    const createButton = await canvas.findByRole("button", { name: CREATE_LABEL })

    // Act - When
    await userEvent.click(createButton)

    // Assert - Then
    const expected = [
      "Association est obligatoire.",
      "Catégorie est obligatoire.",
      "Sujet est obligatoire.",
      "Message est obligatoire.",
    ]
    const output = (await canvas.findAllByRole("alert")).map((alert) => {
      return alert.textContent
    })
    await expect(output).toEqual(expected)
    await waitFor(async () => {
      await expect(await canvas.findByLabelText(ASSOCIATION_LABEL)).toHaveFocus()
    })
    await expect(args.onCreate).not.toHaveBeenCalled()
  },
)

SeveralAssociations.test(
  "should refuse a subject longer than the maximum length",
  async ({ canvas, userEvent }) => {
    // Arrange - Given
    const subjectInput = await canvas.findByLabelText(SUBJECT_LABEL)
    await userEvent.click(subjectInput)

    // Act - When
    await userEvent.paste("a".repeat(TICKET_SUBJECT_MAX_LENGTH + 1))
    await userEvent.tab()

    // Assert - Then
    const expected = `${TICKET_SUBJECT_MAX_LENGTH}`
    await expect(await canvas.findByRole("alert")).toHaveTextContent(expected)
  },
)

SeveralAssociations.test("should go back to the tickets when cancelling", async ({ canvas }) => {
  // Arrange - Given
  const name = "Annuler"

  // Act - When
  const output = await canvas.findByRole("link", { name })

  // Assert - Then
  const expected = "/user/tickets"
  await expect(output).toHaveAttribute("href", expected)
})

export const OneAssociation = meta.story({
  args: { associationOnly: { id: ASSOCIATION_CNAMUS_MOCK.id, name: ASSOCIATION_CNAMUS_MOCK.name } },
})

OneAssociation.test(
  "should open the ticket for the only association of the user, without asking for it",
  async ({ canvas, canvasElement, userEvent, args }) => {
    // Arrange - Given
    await chooseOption({ canvasElement, userEvent, label: CATEGORY_LABEL, option: "Paiement" })
    await userEvent.type(await canvas.findByLabelText(SUBJECT_LABEL), SUBJECT)
    await userEvent.type(await canvas.findByLabelText(MESSAGE_LABEL), MESSAGE)

    // Act - When
    await userEvent.click(await canvas.findByRole("button", { name: CREATE_LABEL }))

    // Assert - Then
    const expected = {
      associationId: ASSOCIATION_CNAMUS_MOCK.id,
      category: "payment",
      priority: TICKET_PRIORITY_DEFAULT,
      subject: SUBJECT,
      message: MESSAGE,
    }
    await expect(args.onCreate).toHaveBeenCalledWith(expected)
    await expect(canvas.queryByLabelText(ASSOCIATION_LABEL)).toBeNull()
  },
)
