import type { UserGetOutput } from "@repo/models/AuthUser"
import { USER_DISPLAY_NAME_MIN_LENGTH } from "@repo/models/AuthUser"
import { ASSOCIATION_ADECAWEB_MOCK, ASSOCIATIONS_MOCK } from "@repo/models/mock/Association"
import {
  USER_SEARCH_ITEM_CAMILLE_MOCK,
  USER_SEARCH_ITEM_THEO_MOCK,
  USER_THEO_MOCK,
} from "@repo/models/mock/AuthUser"
import { expect, fn, waitFor, within } from "storybook/test"
import { preview } from "../../../../../.storybook/preview.tsx"
import { UserUpdateFormUI } from "./UserUpdateFormUI.tsx"

const DISPLAY_NAME_LABEL = /Nom/u
const ROLE_LABEL = /Rôle/u
const ASSOCIATIONS_LABEL = "Associations"
const SUPER_ADMINISTRATOR_LABEL = "Super administrateur"
const SAVE_LABEL = "Enregistrer"
const CANCEL_LABEL = "Annuler"

const getUserGetOutput = (
  user: typeof USER_SEARCH_ITEM_CAMILLE_MOCK | typeof USER_SEARCH_ITEM_THEO_MOCK,
): UserGetOutput => {
  const { id, displayName, email, role, associations } = user
  return { id, displayName, email, role, associations: [...associations] }
}

const USER_CAMILLE = getUserGetOutput(USER_SEARCH_ITEM_CAMILLE_MOCK)

const meta = preview.meta({
  title: "User/UserUpdateFormUI",
  component: UserUpdateFormUI,
  args: {
    user: USER_CAMILLE,
    associations: [...ASSOCIATIONS_MOCK],
    authenticatedUser: USER_THEO_MOCK,
    onUpdate: fn(async () => {
      return true
    }),
  },
})
export default meta

export const UserUpdateForm = meta.story({})

UserUpdateForm.test(
  "should save the updated display name with the unchanged role and associations",
  async ({ canvas, userEvent, args }) => {
    // Arrange - Given
    const displayNameInput = await canvas.findByLabelText(DISPLAY_NAME_LABEL)
    await userEvent.clear(displayNameInput)
    await userEvent.type(displayNameInput, "Camille DURAND")

    // Act - When
    await userEvent.click(await canvas.findByRole("button", { name: SAVE_LABEL }))

    // Assert - Then
    const expected = {
      displayName: "Camille DURAND",
      role: USER_CAMILLE.role,
      associationIds: USER_CAMILLE.associations.map((association) => {
        return association.id
      }),
    }
    await expect(args.onUpdate).toHaveBeenCalledWith(expected)
  },
)

UserUpdateForm.test("should disable saving until a field changes", async ({ canvas }) => {
  // Arrange - Given
  const expected = true

  // Act - When
  const output = (await canvas.findByRole("button", { name: SAVE_LABEL })).hasAttribute("disabled")

  // Assert - Then
  await expect(output).toBe(expected)
})

UserUpdateForm.test(
  "should restore the saved values when cancelling",
  async ({ canvas, userEvent }) => {
    // Arrange - Given
    const displayNameInput = await canvas.findByLabelText(DISPLAY_NAME_LABEL)
    await userEvent.type(displayNameInput, " DURAND")

    // Act - When
    await userEvent.click(await canvas.findByRole("button", { name: CANCEL_LABEL }))

    // Assert - Then
    const expected = USER_CAMILLE.displayName
    await expect(displayNameInput).toHaveValue(expected)
  },
)

UserUpdateForm.test(
  "should remove the associations of a user promoted to super administrator",
  async ({ canvas, canvasElement, userEvent, args }) => {
    // Arrange - Given
    const body = within(canvasElement.ownerDocument.body)
    await userEvent.click(await canvas.findByLabelText(ROLE_LABEL))
    await userEvent.click(await body.findByRole("option", { name: SUPER_ADMINISTRATOR_LABEL }))

    // Act - When
    await userEvent.click(await canvas.findByRole("button", { name: SAVE_LABEL }))

    // Assert - Then
    const expected = {
      displayName: USER_CAMILLE.displayName,
      role: "superAdministrator",
      associationIds: [],
    }
    await expect(args.onUpdate).toHaveBeenCalledWith(expected)
  },
)

UserUpdateForm.test(
  "should lock the associations once the role is super administrator",
  async ({ canvas, canvasElement, userEvent }) => {
    // Arrange - Given
    const body = within(canvasElement.ownerDocument.body)
    await userEvent.click(await canvas.findByLabelText(ROLE_LABEL))

    // Act - When
    await userEvent.click(await body.findByRole("option", { name: SUPER_ADMINISTRATOR_LABEL }))

    // Assert - Then
    const output = await canvas.findByLabelText(ASSOCIATIONS_LABEL)
    await expect(output).toBeDisabled()
    await expect(output).not.toHaveTextContent(ASSOCIATION_ADECAWEB_MOCK.name)
  },
)

UserUpdateForm.test(
  "should not show an error while the display name is being typed",
  async ({ canvas, userEvent }) => {
    // Arrange - Given
    const displayNameInput = await canvas.findByLabelText(DISPLAY_NAME_LABEL)

    // Act - When
    await userEvent.clear(displayNameInput)

    // Assert - Then
    const expected = null
    await expect(canvas.queryByRole("alert")).toBe(expected)
  },
)

UserUpdateForm.test(
  "should show the error of a display name shorter than the minimum length once the field is left",
  async ({ canvas, userEvent }) => {
    // Arrange - Given
    const displayNameInput = await canvas.findByLabelText(DISPLAY_NAME_LABEL)
    await userEvent.clear(displayNameInput)
    await userEvent.type(displayNameInput, "Camille".slice(0, USER_DISPLAY_NAME_MIN_LENGTH - 1))

    // Act - When
    await userEvent.tab()

    // Assert - Then
    const expected = `Nom doit contenir au moins ${USER_DISPLAY_NAME_MIN_LENGTH} caractères.`
    await expect(await canvas.findByRole("alert")).toHaveTextContent(expected)
    await expect(displayNameInput).toHaveAttribute("aria-invalid", "true")
  },
)

UserUpdateForm.test(
  "should show the errors and focus the first invalid field when saving, without saving",
  async ({ canvas, userEvent, args }) => {
    // Arrange - Given
    const displayNameInput = await canvas.findByLabelText(DISPLAY_NAME_LABEL)
    await userEvent.clear(displayNameInput)
    await userEvent.click(await canvas.findByLabelText(ROLE_LABEL))
    await userEvent.keyboard("{Escape}")

    // Act - When
    await userEvent.click(await canvas.findByRole("button", { name: SAVE_LABEL }))

    // Assert - Then
    const expected = "Nom est obligatoire."
    await expect(await canvas.findByRole("alert")).toHaveTextContent(expected)
    await waitFor(async () => {
      await expect(displayNameInput).toHaveFocus()
    })
    await expect(args.onUpdate).not.toHaveBeenCalled()
  },
)

UserUpdateForm.test(
  "should show the error of a field still being typed when saving with the keyboard",
  async ({ canvas, userEvent, args }) => {
    // Arrange - Given
    const displayNameInput = await canvas.findByLabelText(DISPLAY_NAME_LABEL)
    await userEvent.clear(displayNameInput)

    // Act - When
    await userEvent.keyboard("{Enter}")

    // Assert - Then
    const expected = "Nom est obligatoire."
    await expect(await canvas.findByRole("alert")).toHaveTextContent(expected)
    await waitFor(async () => {
      await expect(displayNameInput).toHaveFocus()
    })
    await expect(args.onUpdate).not.toHaveBeenCalled()
  },
)

/** A super administrator never updates their own role, so nobody is left to manage the platform by mistake. */
export const OwnAccount = meta.story({
  args: {
    user: getUserGetOutput(USER_SEARCH_ITEM_THEO_MOCK),
  },
})

OwnAccount.test("should lock the role of the authenticated user", async ({ canvas }) => {
  // Arrange - Given
  const roleCombobox = await canvas.findByLabelText(ROLE_LABEL)

  // Act - When
  const output = roleCombobox.hasAttribute("disabled")

  // Assert - Then
  const expected = true
  await expect(output).toBe(expected)
})

/** Only a super administrator updates users, an association administrator reads them. */
export const ReadOnly = meta.story({
  args: {
    authenticatedUser: { id: USER_SEARCH_ITEM_CAMILLE_MOCK.id, role: "associationAdministrator" },
    user: { ...USER_CAMILLE, id: USER_THEO_MOCK.id },
  },
})

ReadOnly.test("should offer no way to save", async ({ canvas }) => {
  // Arrange - Given
  const expected = null

  // Act - When
  const output = canvas.queryByRole("button", { name: SAVE_LABEL })

  // Assert - Then
  await expect(output).toBe(expected)
  await expect(await canvas.findByLabelText(DISPLAY_NAME_LABEL)).toHaveAttribute("readonly")
})
