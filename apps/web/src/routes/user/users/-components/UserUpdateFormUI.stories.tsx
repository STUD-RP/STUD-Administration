import type { UserGetOutput } from "@repo/models/AuthUser"
import {
  ASSOCIATION_ADECAWEB_MOCK,
  ASSOCIATION_CNAMUS_MOCK,
  ASSOCIATIONS_MOCK,
} from "@repo/models/mock/Association"
import {
  USER_SEARCH_ITEM_CAMILLE_MOCK,
  USER_SEARCH_ITEM_THEO_MOCK,
  USER_THEO_MOCK,
} from "@repo/models/mock/AuthUser"
import { useState } from "react"
import { expect, fn, within } from "storybook/test"
import { preview } from "../../../../../.storybook/preview.tsx"
import type { UserUpdateFormUIProps } from "./UserUpdateFormUI.tsx"
import { UserUpdateFormUI } from "./UserUpdateFormUI.tsx"

const DISPLAY_NAME_LABEL = "Nom"
const EMAIL_LABEL = "E-mail"
const ROLE_LABEL = "Rôle"
const ASSOCIATIONS_LABEL = "Associations"
const SUPER_ADMINISTRATOR_LABEL = "Super administrateur"
const ASSOCIATION_ADMINISTRATOR_LABEL = "Administrateur d'association"
const SAVE_LABEL = "Enregistrer"
const CANCEL_LABEL = "Annuler"

const getUserGetOutput = (
  user: typeof USER_SEARCH_ITEM_CAMILLE_MOCK | typeof USER_SEARCH_ITEM_THEO_MOCK,
): UserGetOutput => {
  const { id, displayName, email, role, associations } = user
  return { id, displayName, email, role, associations: [...associations] }
}

const USER_CAMILLE = getUserGetOutput(USER_SEARCH_ITEM_CAMILLE_MOCK)

const ASSOCIATION_SEARCH: UserUpdateFormUIProps["associationSearch"] = {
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
  title: "User/UserUpdateFormUI",
  component: UserUpdateFormUI,
  args: {
    user: USER_CAMILLE,
    associationSearch: ASSOCIATION_SEARCH,
    authenticatedUser: USER_THEO_MOCK,
    onUpdate: fn(async () => {
      return true
    }),
  },
})
export default meta

export const UserUpdateForm = meta.story({})

UserUpdateForm.test(
  "should save the chosen associations",
  async ({ canvas, canvasElement, userEvent, args }) => {
    // Arrange - Given
    const body = within(canvasElement.ownerDocument.body)
    await userEvent.click(await canvas.findByLabelText(ASSOCIATIONS_LABEL))
    await userEvent.click(await body.findByRole("option", { name: ASSOCIATION_ADECAWEB_MOCK.name }))
    await userEvent.keyboard("{Escape}")

    // Act - When
    await userEvent.click(await canvas.findByRole("button", { name: SAVE_LABEL }))

    // Assert - Then
    const expected = { associationIds: [ASSOCIATION_CNAMUS_MOCK.id] }
    await expect(args.onUpdate).toHaveBeenCalledWith(expected)
  },
)

UserUpdateForm.test("should disable saving until a field changes", async ({ canvas }) => {
  // Arrange - Given
  const name = SAVE_LABEL

  // Act - When
  const output = await canvas.findByRole("button", { name })

  // Assert - Then
  await expect(output).toBeDisabled()
})

UserUpdateForm.test(
  "should restore the saved associations when cancelling",
  async ({ canvas, canvasElement, userEvent }) => {
    // Arrange - Given
    const body = within(canvasElement.ownerDocument.body)
    const associationsCombobox = await canvas.findByLabelText(ASSOCIATIONS_LABEL)
    await userEvent.click(associationsCombobox)
    await userEvent.click(await body.findByRole("option", { name: ASSOCIATION_ADECAWEB_MOCK.name }))
    await userEvent.keyboard("{Escape}")
    await expect(associationsCombobox).not.toHaveTextContent(ASSOCIATION_ADECAWEB_MOCK.name)

    // Act - When
    await userEvent.click(await canvas.findByRole("button", { name: CANCEL_LABEL }))

    // Assert - Then
    const expected = ASSOCIATION_ADECAWEB_MOCK.name
    await expect(associationsCombobox).toHaveTextContent(expected)
  },
)

UserUpdateForm.test(
  "should show the name, the email and the role of the user without letting anyone change them",
  async ({ canvas }) => {
    // Arrange - Given
    const labels = [DISPLAY_NAME_LABEL, EMAIL_LABEL, ROLE_LABEL]

    // Act - When
    const output = await Promise.all(
      labels.map(async (name) => {
        return await canvas.findByRole<HTMLInputElement>("textbox", { name })
      }),
    )

    // Assert - Then
    const expected = [USER_CAMILLE.displayName, USER_CAMILLE.email, ASSOCIATION_ADMINISTRATOR_LABEL]
    await expect(
      output.map((input) => {
        return input.value
      }),
    ).toEqual(expected)
    for (const input of output) {
      await expect(input).toHaveAttribute("readonly")
    }
  },
)

/** A super administrator manages every association, and only the operator of the accounts changes that. */
export const OfSuperAdministrator = meta.story({
  args: {
    user: getUserGetOutput(USER_SEARCH_ITEM_THEO_MOCK),
  },
})

OfSuperAdministrator.test(
  "should lock the associations of a super administrator",
  async ({ canvas }) => {
    // Arrange - Given
    const label = ASSOCIATIONS_LABEL

    // Act - When
    const output = await canvas.findByLabelText(label)

    // Assert - Then
    await expect(output).toBeDisabled()
    await expect(await canvas.findByLabelText(ROLE_LABEL)).toHaveValue(SUPER_ADMINISTRATOR_LABEL)
    await expect(canvas.queryByRole("button", { name: SAVE_LABEL })).toBeNull()
  },
)

/** Only a super administrator updates users, an association administrator reads them. */
export const ReadOnly = meta.story({
  args: {
    authenticatedUser: { role: "associationAdministrator" },
  },
})

ReadOnly.test("should offer no way to save", async ({ canvas }) => {
  // Arrange - Given
  const expected = null

  // Act - When
  const output = canvas.queryByRole("button", { name: SAVE_LABEL })

  // Assert - Then
  await expect(output).toBe(expected)
  await expect(await canvas.findByLabelText(ASSOCIATIONS_LABEL)).toBeDisabled()
})

/** The associations load page by page, so the ones of the user may not be loaded yet. */
export const AssociationsNotLoaded = meta.story({
  args: {
    associationSearch: { ...ASSOCIATION_SEARCH, items: [] },
  },
})

AssociationsNotLoaded.test(
  "should show the associations of the user before they are loaded",
  async ({ canvas }) => {
    // Arrange - Given
    const expected = ASSOCIATION_ADECAWEB_MOCK.name

    // Act - When
    const output = await canvas.findByLabelText(ASSOCIATIONS_LABEL)

    // Assert - Then
    await expect(output).toHaveTextContent(expected)
  },
)

const UserUpdateFormSearchingAssociations: React.FC<UserUpdateFormUIProps> = (props) => {
  const { associationSearch } = props
  const [searchValue, setSearchValue] = useState("")

  return (
    <UserUpdateFormUI
      {...props}
      associationSearch={{
        items: associationSearch.items.filter((association) => {
          return association.name.includes(searchValue)
        }),
        search: { ...associationSearch.search, value: searchValue, onChange: setSearchValue },
      }}
    />
  )
}

export const SearchingAssociations = meta.story({
  args: {
    user: { ...USER_CAMILLE, associations: [] },
  },
  render: (args) => {
    return <UserUpdateFormSearchingAssociations {...args} />
  },
})

SearchingAssociations.test(
  "should keep a chosen association while searching for another one",
  async ({ canvas, canvasElement, userEvent }) => {
    // Arrange - Given
    const body = within(canvasElement.ownerDocument.body)
    const associationsCombobox = await canvas.findByLabelText(ASSOCIATIONS_LABEL)
    await userEvent.click(associationsCombobox)
    await userEvent.click(await body.findByRole("option", { name: ASSOCIATION_CNAMUS_MOCK.name }))

    // Act - When
    await userEvent.type(
      await body.findByPlaceholderText("Rechercher..."),
      ASSOCIATION_ADECAWEB_MOCK.name,
    )
    await userEvent.click(await body.findByRole("option", { name: ASSOCIATION_ADECAWEB_MOCK.name }))

    // Assert - Then
    await expect(associationsCombobox).toHaveTextContent(ASSOCIATION_CNAMUS_MOCK.name)
    await expect(associationsCombobox).toHaveTextContent(ASSOCIATION_ADECAWEB_MOCK.name)
  },
)
