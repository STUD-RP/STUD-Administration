import type { UserCreateConflictErrorData } from "@repo/models/AuthUser"
import { ASSOCIATION_CNAMUS_MOCK, ASSOCIATIONS_MOCK } from "@repo/models/mock/Association"
import { useState } from "react"
import type { UserEventObject } from "storybook/test"
import { expect, fn, waitFor, within } from "storybook/test"
import { preview } from "../../../../../.storybook/preview.tsx"
import type { UserCreateFormUIProps } from "./UserCreateFormUI.tsx"
import { UserCreateFormUI } from "./UserCreateFormUI.tsx"

const FIRST_NAME_LABEL = /Prénom/u
const LAST_NAME_LABEL = /Nom de famille/u
const EMAIL_LABEL = /E-mail/u
const ASSOCIATIONS_LABEL = /Associations/u
const CREATE_LABEL = "Créer"
const CANCEL_LABEL = "Annuler"
const ALREADY_ASSIGNED_ERROR = "Cette personne administre déjà ces associations."
const STAFF_ERROR = "Cette personne fait partie de l'équipe de la plateforme."

const FIRST_NAME = "Camille"
const LAST_NAME = "MARTIN"
const EMAIL = "camille.martin@example.com"

const ASSOCIATION_SEARCH: UserCreateFormUIProps["associationSearch"] = {
  items: [...ASSOCIATIONS_MOCK],
  search: {
    value: "",
    onChange: fn(),
    isLoading: false,
    isError: false,
    hasMore: false,
    isLoadingMore: false,
    onLoadMore: fn(),
  },
}

interface FillUserInput {
  canvasElement: HTMLElement
  userEvent: Pick<UserEventObject, "type" | "click" | "keyboard">
  email: string
}

const fillUser = async (input: FillUserInput): Promise<void> => {
  const { canvasElement, userEvent, email } = input
  const canvas = within(canvasElement)
  const body = within(canvasElement.ownerDocument.body)
  await userEvent.type(await canvas.findByLabelText(FIRST_NAME_LABEL), FIRST_NAME)
  await userEvent.type(await canvas.findByLabelText(LAST_NAME_LABEL), LAST_NAME)
  await userEvent.type(await canvas.findByLabelText(EMAIL_LABEL), email)
  await userEvent.click(await canvas.findByLabelText(ASSOCIATIONS_LABEL))
  await userEvent.click(await body.findByRole("option", { name: ASSOCIATION_CNAMUS_MOCK.name }))
  await userEvent.keyboard("{Escape}")
}

const meta = preview.meta({
  title: "User/UserCreateFormUI",
  component: UserCreateFormUI,
  args: {
    associationSearch: ASSOCIATION_SEARCH,
    conflict: null,
    onCreate: fn(async () => {}),
  },
})
export default meta

export const UserCreateForm = meta.story({})

UserCreateForm.test(
  "should create a user with the chosen associations",
  async ({ canvas, canvasElement, userEvent, args }) => {
    // Arrange - Given
    await fillUser({ canvasElement, userEvent, email: EMAIL })

    // Act - When
    await userEvent.click(await canvas.findByRole("button", { name: CREATE_LABEL }))

    // Assert - Then
    const expected = {
      email: EMAIL,
      firstName: FIRST_NAME,
      lastName: LAST_NAME,
      associationIds: [ASSOCIATION_CNAMUS_MOCK.id],
    }
    await expect(args.onCreate).toHaveBeenCalledWith(expected)
  },
)

UserCreateForm.test(
  "should show the errors and focus the first invalid field when creating an empty user",
  async ({ canvas, userEvent, args }) => {
    // Arrange - Given
    const createButton = await canvas.findByRole("button", { name: CREATE_LABEL })

    // Act - When
    await userEvent.click(createButton)

    // Assert - Then
    const expected = [
      "Prénom est obligatoire.",
      "Nom de famille est obligatoire.",
      "E-mail est obligatoire.",
      "Associations est obligatoire.",
    ]
    const output = (await canvas.findAllByRole("alert")).map((alert) => {
      return alert.textContent
    })
    await expect(output).toEqual(expected)
    await waitFor(async () => {
      await expect(await canvas.findByLabelText(FIRST_NAME_LABEL)).toHaveFocus()
    })
    await expect(args.onCreate).not.toHaveBeenCalled()
  },
)

UserCreateForm.test("should go back to the users when cancelling", async ({ canvas }) => {
  // Arrange - Given
  const expected = "/user/users"

  // Act - When
  const output = await canvas.findByRole("link", { name: CANCEL_LABEL })

  // Assert - Then
  await expect(output).toHaveAttribute("href", expected)
})

type UserCreateFormInConflictProps = UserCreateFormUIProps & {
  reason: UserCreateConflictErrorData["reason"]
}

const UserCreateFormInConflict: React.FC<UserCreateFormInConflictProps> = (props) => {
  const { reason, ...rest } = props
  const [conflict, setConflict] = useState<UserCreateFormUIProps["conflict"]>(null)

  return (
    <UserCreateFormUI
      {...rest}
      conflict={conflict}
      onCreate={async (userCreate) => {
        setConflict({ email: userCreate.email, reason })
      }}
    />
  )
}

/** The person already administers the chosen associations, which only the API knows. */
export const AlreadyAssigned = meta.story({
  render: (args) => {
    return <UserCreateFormInConflict {...args} reason="alreadyAssigned" />
  },
})

AlreadyAssigned.test(
  "should show the error under the email, focus it and keep the typed values",
  async ({ canvas, canvasElement, userEvent }) => {
    // Arrange - Given
    const email = EMAIL.toUpperCase()
    await fillUser({ canvasElement, userEvent, email })

    // Act - When
    await userEvent.click(await canvas.findByRole("button", { name: CREATE_LABEL }))

    // Assert - Then
    const expected = ALREADY_ASSIGNED_ERROR
    const emailInput = await canvas.findByLabelText(EMAIL_LABEL)
    await expect(await canvas.findByRole("alert")).toHaveTextContent(expected)
    await expect(emailInput).toHaveAttribute("aria-invalid", "true")
    await waitFor(async () => {
      await expect(emailInput).toHaveFocus()
    })
    await expect(await canvas.findByLabelText(FIRST_NAME_LABEL)).toHaveValue(FIRST_NAME)
    await expect(emailInput).toHaveValue(email)
  },
)

AlreadyAssigned.test(
  "should remove the error once the email changes",
  async ({ canvas, canvasElement, userEvent }) => {
    // Arrange - Given
    await fillUser({ canvasElement, userEvent, email: EMAIL })
    await userEvent.click(await canvas.findByRole("button", { name: CREATE_LABEL }))
    await canvas.findByRole("alert")

    // Act - When
    await userEvent.type(await canvas.findByLabelText(EMAIL_LABEL), ".org")

    // Assert - Then
    const expected = null
    await expect(canvas.queryByRole("alert")).toBe(expected)
  },
)

/** The person belongs to the team of the platform, whose accounts are managed elsewhere. */
export const Staff = meta.story({
  render: (args) => {
    return <UserCreateFormInConflict {...args} reason="staff" />
  },
})

Staff.test(
  "should tell that the person belongs to the team of the platform",
  async ({ canvas, canvasElement, userEvent }) => {
    // Arrange - Given
    await fillUser({ canvasElement, userEvent, email: EMAIL })

    // Act - When
    await userEvent.click(await canvas.findByRole("button", { name: CREATE_LABEL }))

    // Assert - Then
    const expected = STAFF_ERROR
    await expect(await canvas.findByRole("alert")).toHaveTextContent(expected)
  },
)
