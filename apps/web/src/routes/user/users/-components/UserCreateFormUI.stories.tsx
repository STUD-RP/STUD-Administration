import {
  ASSOCIATION_ADECAWEB_MOCK,
  ASSOCIATION_CNAMUS_MOCK,
  ASSOCIATIONS_MOCK,
} from "@repo/models/mock/Association"
import { useState } from "react"
import { expect, fn, waitFor, within } from "storybook/test"
import { preview } from "../../../../../.storybook/preview.tsx"
import type { UserCreateFormUIProps } from "./UserCreateFormUI.tsx"
import { UserCreateFormUI } from "./UserCreateFormUI.tsx"

const DISPLAY_NAME_LABEL = /Nom/u
const EMAIL_LABEL = /E-mail/u
const ROLE_LABEL = /Rôle/u
const ASSOCIATIONS_LABEL = "Associations"
const SUPER_ADMINISTRATOR_LABEL = "Super administrateur"
const ASSOCIATION_ADMINISTRATOR_LABEL = "Administrateur d'association"
const CREATE_LABEL = "Créer"
const CANCEL_LABEL = "Annuler"
const EMAIL_ALREADY_USED_ERROR = "Un autre utilisateur a déjà cet e-mail."

const DISPLAY_NAME = "Camille MARTIN"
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

const meta = preview.meta({
  title: "User/UserCreateFormUI",
  component: UserCreateFormUI,
  args: {
    associationSearch: ASSOCIATION_SEARCH,
    emailAlreadyUsed: null,
    onCreate: fn(async () => {}),
  },
})
export default meta

export const UserCreateForm = meta.story({})

UserCreateForm.test(
  "should create an association administrator without any association by default",
  async ({ canvas, userEvent, args }) => {
    // Arrange - Given
    await userEvent.type(await canvas.findByLabelText(DISPLAY_NAME_LABEL), DISPLAY_NAME)
    await userEvent.type(await canvas.findByLabelText(EMAIL_LABEL), EMAIL)

    // Act - When
    await userEvent.click(await canvas.findByRole("button", { name: CREATE_LABEL }))

    // Assert - Then
    const expected = {
      displayName: DISPLAY_NAME,
      email: EMAIL,
      role: "associationAdministrator",
      associationIds: [],
    }
    await expect(args.onCreate).toHaveBeenCalledWith(expected)
    await expect(await canvas.findByLabelText(ROLE_LABEL)).toHaveTextContent(
      ASSOCIATION_ADMINISTRATOR_LABEL,
    )
  },
)

UserCreateForm.test(
  "should create a user with the chosen associations",
  async ({ canvas, canvasElement, userEvent, args }) => {
    // Arrange - Given
    const body = within(canvasElement.ownerDocument.body)
    await userEvent.type(await canvas.findByLabelText(DISPLAY_NAME_LABEL), DISPLAY_NAME)
    await userEvent.type(await canvas.findByLabelText(EMAIL_LABEL), EMAIL)
    await userEvent.click(await canvas.findByLabelText(ASSOCIATIONS_LABEL))
    await userEvent.click(await body.findByRole("option", { name: ASSOCIATION_CNAMUS_MOCK.name }))
    await userEvent.click(await body.findByRole("option", { name: ASSOCIATION_ADECAWEB_MOCK.name }))
    await userEvent.keyboard("{Escape}")

    // Act - When
    await userEvent.click(await canvas.findByRole("button", { name: CREATE_LABEL }))

    // Assert - Then
    const expected = {
      displayName: DISPLAY_NAME,
      email: EMAIL,
      role: "associationAdministrator",
      associationIds: [ASSOCIATION_CNAMUS_MOCK.id, ASSOCIATION_ADECAWEB_MOCK.id],
    }
    await expect(args.onCreate).toHaveBeenCalledWith(expected)
  },
)

UserCreateForm.test(
  "should remove and lock the associations of a super administrator",
  async ({ canvas, canvasElement, userEvent, args }) => {
    // Arrange - Given
    const body = within(canvasElement.ownerDocument.body)
    await userEvent.type(await canvas.findByLabelText(DISPLAY_NAME_LABEL), DISPLAY_NAME)
    await userEvent.type(await canvas.findByLabelText(EMAIL_LABEL), EMAIL)
    const associationsCombobox = await canvas.findByLabelText(ASSOCIATIONS_LABEL)
    await userEvent.click(associationsCombobox)
    await userEvent.click(await body.findByRole("option", { name: ASSOCIATION_CNAMUS_MOCK.name }))
    await userEvent.keyboard("{Escape}")
    await userEvent.click(await canvas.findByLabelText(ROLE_LABEL))
    await userEvent.click(await body.findByRole("option", { name: SUPER_ADMINISTRATOR_LABEL }))

    // Act - When
    await userEvent.click(await canvas.findByRole("button", { name: CREATE_LABEL }))

    // Assert - Then
    const expected = {
      displayName: DISPLAY_NAME,
      email: EMAIL,
      role: "superAdministrator",
      associationIds: [],
    }
    await expect(args.onCreate).toHaveBeenCalledWith(expected)
    await expect(associationsCombobox).toBeDisabled()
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
    const expected = ["Nom est obligatoire.", "E-mail est obligatoire."]
    const output = (await canvas.findAllByRole("alert")).map((alert) => {
      return alert.textContent
    })
    await expect(output).toEqual(expected)
    await waitFor(async () => {
      await expect(await canvas.findByLabelText(DISPLAY_NAME_LABEL)).toHaveFocus()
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

const UserCreateFormEmailAlreadyUsed: React.FC<UserCreateFormUIProps> = (props) => {
  const [emailAlreadyUsed, setEmailAlreadyUsed] =
    useState<UserCreateFormUIProps["emailAlreadyUsed"]>(null)

  return (
    <UserCreateFormUI
      {...props}
      emailAlreadyUsed={emailAlreadyUsed}
      onCreate={async (userCreate) => {
        setEmailAlreadyUsed(userCreate.email)
      }}
    />
  )
}

/** Another user already has the email, which only the API knows. */
export const EmailAlreadyUsed = meta.story({
  render: (args) => {
    return <UserCreateFormEmailAlreadyUsed {...args} />
  },
})

EmailAlreadyUsed.test(
  "should show the error under the email, focus it and keep the typed values",
  async ({ canvas, userEvent }) => {
    // Arrange - Given
    const displayNameInput = await canvas.findByLabelText(DISPLAY_NAME_LABEL)
    const emailInput = await canvas.findByLabelText(EMAIL_LABEL)
    await userEvent.type(displayNameInput, DISPLAY_NAME)
    await userEvent.type(emailInput, EMAIL.toUpperCase())

    // Act - When
    await userEvent.click(await canvas.findByRole("button", { name: CREATE_LABEL }))

    // Assert - Then
    const expected = EMAIL_ALREADY_USED_ERROR
    await expect(await canvas.findByRole("alert")).toHaveTextContent(expected)
    await expect(emailInput).toHaveAttribute("aria-invalid", "true")
    await waitFor(async () => {
      await expect(emailInput).toHaveFocus()
    })
    await expect(displayNameInput).toHaveValue(DISPLAY_NAME)
    await expect(emailInput).toHaveValue(EMAIL.toUpperCase())
  },
)

EmailAlreadyUsed.test(
  "should remove the error once the email changes",
  async ({ canvas, userEvent }) => {
    // Arrange - Given
    const emailInput = await canvas.findByLabelText(EMAIL_LABEL)
    await userEvent.type(await canvas.findByLabelText(DISPLAY_NAME_LABEL), DISPLAY_NAME)
    await userEvent.type(emailInput, EMAIL)
    await userEvent.click(await canvas.findByRole("button", { name: CREATE_LABEL }))
    await canvas.findByRole("alert")

    // Act - When
    await userEvent.type(emailInput, ".org")

    // Assert - Then
    const expected = null
    await expect(canvas.queryByRole("alert")).toBe(expected)
  },
)
