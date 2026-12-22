import { ASSOCIATION_NAME_MIN_LENGTH, formatIBAN, formatSIRET } from "@repo/models/Association"
import { ASSOCIATION_ADECAWEB_MOCK, ASSOCIATION_CNAMUS_MOCK } from "@repo/models/mock/Association"
import { useState } from "react"
import { expect, fn, screen, waitFor } from "storybook/test"
import { preview } from "../../../../../.storybook/preview.tsx"
import type { AssociationFormUIProps } from "./AssociationFormUI.tsx"
import { AssociationFormUI } from "./AssociationFormUI.tsx"
import { ASSOCIATION_EMPTY } from "./associationFormValues.ts"

const NAME_LABEL = /Nom/u
const SIRET_LABEL = "SIRET"
const STREET_LABEL = /Rue/u
const ZIP_CODE_LABEL = /Code postal/u
const CITY_LABEL = /Ville/u
const COUNTRY_LABEL = /Pays/u
const HOLDER_NAME_LABEL = /Titulaire/u
const IBAN_LABEL = /IBAN/u
const BIC_LABEL = /BIC/u
const SAVE_LABEL = "Enregistrer"
const CANCEL_LABEL = "Annuler"
const REMOVE_LABEL = "Supprimer"

const SIRET_INVALID_MESSAGE = "SIRET invalide. Il contient 14 chiffres."
const NAME_ALREADY_USED_MESSAGE = "Ce nom est déjà utilisé."
const SIRET_ALREADY_USED_MESSAGE = "Ce SIRET est déjà utilisé."

const IBAN_INVALID_MESSAGE = "IBAN invalide."
const BIC_INVALID_MESSAGE = "BIC invalide. Il contient 8 ou 11 caractères."
const BANK_ACCOUNT_REMOVE_DESCRIPTION =
  "Sans compte bancaire, l'association ne reçoit plus aucun paiement."

const HOLDER_NAME_REQUIRED_MESSAGE = "Titulaire est obligatoire."
const IBAN_REQUIRED_MESSAGE = "IBAN est obligatoire."
const BIC_REQUIRED_MESSAGE = "BIC est obligatoire."
const STREET_REQUIRED_MESSAGE = "Rue est obligatoire."
const ZIP_CODE_REQUIRED_MESSAGE = "Code postal est obligatoire."
const CITY_REQUIRED_MESSAGE = "Ville est obligatoire."
const COUNTRY_REQUIRED_MESSAGE = "Pays est obligatoire."

const { address: ADDRESS, bankAccount: BANK_ACCOUNT } = ASSOCIATION_CNAMUS_MOCK
const COUNTRY_NAME = "France"
const COUNTRY_EMPTY_NAME = "Aucun"

const getAlertMessages = (alerts: HTMLElement[]): Array<string | null> => {
  return alerts.map((alert) => {
    return alert.textContent
  })
}

interface ClearBankAccountInput {
  canvas: Pick<typeof screen, "findByLabelText">
  userEvent: { clear: (element: Element) => Promise<void> }
}
const clearBankAccount = async (input: ClearBankAccountInput): Promise<void> => {
  const { canvas, userEvent } = input
  await userEvent.clear(await canvas.findByLabelText(HOLDER_NAME_LABEL))
  await userEvent.clear(await canvas.findByLabelText(IBAN_LABEL))
  await userEvent.clear(await canvas.findByLabelText(BIC_LABEL))
}

const meta = preview.meta({
  title: "Association/AssociationFormUI",
  component: AssociationFormUI,
  args: {
    association: ASSOCIATION_CNAMUS_MOCK,
    conflict: null,
    onSave: fn(async () => {
      return true
    }),
  },
})
export default meta

export const AssociationForm = meta.story({})

AssociationForm.test("should show the saved SIRET grouped", async ({ canvas }) => {
  // Arrange - Given
  const siretInput = await canvas.findByLabelText(SIRET_LABEL)

  // Act - When
  const output = siretInput

  // Assert - Then
  const expected = "775 672 271 00001"
  await expect(output).toHaveValue(expected)
})

AssociationForm.test("should disable saving until a field changes", async ({ canvas }) => {
  // Arrange - Given
  const saveButton = await canvas.findByRole("button", { name: SAVE_LABEL })

  // Act - When
  const output = saveButton.hasAttribute("disabled")

  // Assert - Then
  const expected = true
  await expect(output).toBe(expected)
})

AssociationForm.test(
  "should save the updated name with the unchanged SIRET, then disable saving",
  async ({ canvas, userEvent, args }) => {
    // Arrange - Given
    await userEvent.type(await canvas.findByLabelText(NAME_LABEL), " Strasbourg")
    const saveButton = await canvas.findByRole("button", { name: SAVE_LABEL })

    // Act - When
    await userEvent.click(saveButton)

    // Assert - Then
    const expected = {
      name: "CNAMUS Strasbourg",
      siret: ASSOCIATION_CNAMUS_MOCK.siret,
      address: ASSOCIATION_CNAMUS_MOCK.address,
      bankAccount: ASSOCIATION_CNAMUS_MOCK.bankAccount,
    }
    await expect(args.onSave).toHaveBeenCalledWith(expected)
    await waitFor(async () => {
      await expect(saveButton).toBeDisabled()
    })
  },
)

AssociationForm.test(
  "should save an association without a SIRET once it is emptied",
  async ({ canvas, userEvent, args }) => {
    // Arrange - Given
    await userEvent.clear(await canvas.findByLabelText(SIRET_LABEL))

    // Act - When
    await userEvent.click(await canvas.findByRole("button", { name: SAVE_LABEL }))

    // Assert - Then
    const expected = {
      name: ASSOCIATION_CNAMUS_MOCK.name,
      siret: null,
      address: ASSOCIATION_CNAMUS_MOCK.address,
      bankAccount: ASSOCIATION_CNAMUS_MOCK.bankAccount,
    }
    await expect(args.onSave).toHaveBeenCalledWith(expected)
  },
)

AssociationForm.test(
  "should restore the saved values when cancelling",
  async ({ canvas, userEvent }) => {
    // Arrange - Given
    const nameInput = await canvas.findByLabelText(NAME_LABEL)
    await userEvent.type(nameInput, " Strasbourg")

    // Act - When
    await userEvent.click(await canvas.findByRole("button", { name: CANCEL_LABEL }))

    // Assert - Then
    const expected = ASSOCIATION_CNAMUS_MOCK.name
    await expect(nameInput).toHaveValue(expected)
  },
)

AssociationForm.test(
  "should show the error of a SIRET failing the checksum once the field is left",
  async ({ canvas, userEvent }) => {
    // Arrange - Given
    const siretInput = await canvas.findByLabelText(SIRET_LABEL)
    await userEvent.clear(siretInput)
    await userEvent.type(siretInput, "77567227100002")

    // Act - When
    await userEvent.tab()

    // Assert - Then
    const expected = SIRET_INVALID_MESSAGE
    await expect(await canvas.findByRole("alert")).toHaveTextContent(expected)
    await expect(siretInput).toHaveAttribute("aria-invalid", "true")
  },
)

AssociationForm.test(
  "should show the errors and focus the first invalid field when saving, without saving",
  async ({ canvas, userEvent, args }) => {
    // Arrange - Given
    const nameInput = await canvas.findByLabelText(NAME_LABEL)
    await userEvent.clear(nameInput)
    await userEvent.type(
      nameInput,
      ASSOCIATION_CNAMUS_MOCK.name.slice(0, ASSOCIATION_NAME_MIN_LENGTH - 1),
    )

    // Act - When
    await userEvent.click(await canvas.findByRole("button", { name: SAVE_LABEL }))

    // Assert - Then
    const expected = `Nom doit contenir au moins ${ASSOCIATION_NAME_MIN_LENGTH} caractères.`
    await expect(await canvas.findByRole("alert")).toHaveTextContent(expected)
    await waitFor(async () => {
      await expect(nameInput).toHaveFocus()
    })
    await expect(args.onSave).not.toHaveBeenCalled()
  },
)

AssociationForm.test("should show the saved address", async ({ canvas }) => {
  // Arrange - Given
  const countryCombobox = await canvas.findByLabelText(COUNTRY_LABEL)

  // Act - When
  const output = countryCombobox

  // Assert - Then
  const expected = COUNTRY_NAME
  await expect(output).toHaveTextContent(expected)
  await expect(await canvas.findByLabelText(STREET_LABEL)).toHaveValue(ADDRESS.street)
  await expect(await canvas.findByLabelText(ZIP_CODE_LABEL)).toHaveValue(ADDRESS.zipCode)
  await expect(await canvas.findByLabelText(CITY_LABEL)).toHaveValue(ADDRESS.city)
})

AssociationForm.test(
  "should require the country once it is cleared, then save an association without an address once the other fields are emptied too",
  async ({ canvas, userEvent, args }) => {
    // Arrange - Given
    const countryCombobox = await canvas.findByLabelText(COUNTRY_LABEL)
    await userEvent.click(countryCombobox)
    await userEvent.click(await screen.findByRole("option", { name: COUNTRY_NAME }))
    await expect(countryCombobox).toHaveAccessibleName(COUNTRY_EMPTY_NAME)
    await expect(await canvas.findByRole("alert")).toHaveTextContent(COUNTRY_REQUIRED_MESSAGE)
    await userEvent.clear(await canvas.findByLabelText(STREET_LABEL))
    await userEvent.clear(await canvas.findByLabelText(ZIP_CODE_LABEL))
    await userEvent.clear(await canvas.findByLabelText(CITY_LABEL))
    await expect(canvas.queryAllByRole("alert")).toHaveLength(0)

    // Act - When
    await userEvent.click(await canvas.findByRole("button", { name: SAVE_LABEL }))

    // Assert - Then
    const expected = {
      name: ASSOCIATION_CNAMUS_MOCK.name,
      siret: ASSOCIATION_CNAMUS_MOCK.siret,
      address: null,
      bankAccount: ASSOCIATION_CNAMUS_MOCK.bankAccount,
    }
    await expect(args.onSave).toHaveBeenCalledWith(expected)
  },
)

AssociationForm.test(
  "should show the saved bank account, with its IBAN grouped",
  async ({ canvas }) => {
    // Arrange - Given
    const ibanInput = await canvas.findByLabelText(IBAN_LABEL)

    // Act - When
    const output = ibanInput

    // Assert - Then
    const expected = formatIBAN(BANK_ACCOUNT.iban)
    await expect(output).toHaveValue(expected)
    await expect(await canvas.findByLabelText(HOLDER_NAME_LABEL)).toHaveValue(
      BANK_ACCOUNT.holderName,
    )
    await expect(await canvas.findByLabelText(BIC_LABEL)).toHaveValue(BANK_ACCOUNT.bic)
  },
)

AssociationForm.test(
  "should show the error of an IBAN failing the checksum once the field is left",
  async ({ canvas, userEvent }) => {
    // Arrange - Given
    const ibanInput = await canvas.findByLabelText(IBAN_LABEL)
    await userEvent.clear(ibanInput)
    await userEvent.type(ibanInput, "FR0430004008191000765432118")

    // Act - When
    await userEvent.tab()

    // Assert - Then
    const output = (await canvas.findByRole("alert")).textContent
    const expected = IBAN_INVALID_MESSAGE
    await expect(output).toBe(expected)
  },
)

AssociationForm.test(
  "should show the error of an IBAN typed with symbols once the field is left",
  async ({ canvas, userEvent }) => {
    // Arrange - Given
    const ibanInput = await canvas.findByLabelText(IBAN_LABEL)
    await userEvent.clear(ibanInput)
    await userEvent.type(ibanInput, "FR-6 é")

    // Act - When
    await userEvent.tab()

    // Assert - Then
    const output = (await canvas.findByRole("alert")).textContent
    const expected = IBAN_INVALID_MESSAGE
    await expect(output).toBe(expected)
  },
)

AssociationForm.test(
  "should show the error of a BIC with an incomplete branch code once the field is left",
  async ({ canvas, userEvent }) => {
    // Arrange - Given
    const bicInput = await canvas.findByLabelText(BIC_LABEL)
    await userEvent.clear(bicInput)
    await userEvent.type(bicInput, "BNPAFRPPX")

    // Act - When
    await userEvent.tab()

    // Assert - Then
    const output = (await canvas.findByRole("alert")).textContent
    const expected = BIC_INVALID_MESSAGE
    await expect(output).toBe(expected)
  },
)

AssociationForm.test(
  "should save a changed bank account without its spaces, and ask for no confirmation",
  async ({ canvas, userEvent, args }) => {
    // Arrange - Given
    const ibanInput = await canvas.findByLabelText(IBAN_LABEL)
    const ibanTyped = "de32 66451346 0012345678"
    await userEvent.clear(ibanInput)
    await userEvent.type(ibanInput, ibanTyped)
    await expect(ibanInput).toHaveValue(ibanTyped)

    // Act - When
    await userEvent.click(await canvas.findByRole("button", { name: SAVE_LABEL }))

    // Assert - Then
    const expected = { ...BANK_ACCOUNT, iban: "DE32664513460012345678" }
    await expect(args.onSave).toHaveBeenCalledWith(
      expect.objectContaining({ bankAccount: expected }),
    )
    await expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  },
)

AssociationForm.test(
  "should ask for confirmation before removing the bank account, then save the association without it",
  async ({ canvas, userEvent, args }) => {
    // Arrange - Given
    await clearBankAccount({ canvas, userEvent })
    await userEvent.click(await canvas.findByRole("button", { name: SAVE_LABEL }))
    await expect(await screen.findByRole("dialog")).toHaveTextContent(
      BANK_ACCOUNT_REMOVE_DESCRIPTION,
    )
    await expect(args.onSave).not.toHaveBeenCalled()

    // Act - When
    await userEvent.click(await screen.findByRole("button", { name: REMOVE_LABEL }))

    // Assert - Then
    const expected = {
      name: ASSOCIATION_CNAMUS_MOCK.name,
      siret: ASSOCIATION_CNAMUS_MOCK.siret,
      address: ADDRESS,
      bankAccount: null,
    }
    await waitFor(async () => {
      await expect(args.onSave).toHaveBeenCalledWith(expected)
    })
    await waitFor(async () => {
      await expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    })
  },
)

AssociationForm.test(
  "should save nothing, keep the values and focus the save button when cancelling the confirmation, then ask again",
  async ({ canvas, userEvent, args }) => {
    // Arrange - Given
    const nameInput = await canvas.findByLabelText(NAME_LABEL)
    await userEvent.type(nameInput, " Strasbourg")
    await clearBankAccount({ canvas, userEvent })
    const saveButton = await canvas.findByRole("button", { name: SAVE_LABEL })
    await userEvent.click(saveButton)
    await screen.findByRole("dialog")

    // Act - When
    await userEvent.click(await screen.findByRole("button", { name: CANCEL_LABEL }))

    // Assert - Then
    const expected = "CNAMUS Strasbourg"
    await waitFor(async () => {
      await expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    })
    await expect(args.onSave).not.toHaveBeenCalled()
    await expect(nameInput).toHaveValue(expected)
    await expect(await canvas.findByLabelText(IBAN_LABEL)).toHaveValue("")
    await waitFor(async () => {
      await expect(saveButton).toHaveFocus()
    })
    await expect(saveButton).toBeEnabled()
    await userEvent.click(saveButton)
    await expect(await screen.findByRole("dialog")).toBeInTheDocument()
  },
)

AssociationForm.test(
  "should show the errors instead of the confirmation when another field is invalid",
  async ({ canvas, userEvent, args }) => {
    // Arrange - Given
    await clearBankAccount({ canvas, userEvent })
    await userEvent.clear(await canvas.findByLabelText(NAME_LABEL))

    // Act - When
    await userEvent.click(await canvas.findByRole("button", { name: SAVE_LABEL }))

    // Assert - Then
    const expected = "Nom est obligatoire."
    await expect(await canvas.findByRole("alert")).toHaveTextContent(expected)
    await expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    await expect(args.onSave).not.toHaveBeenCalled()
  },
)

export const WithoutBankAccount = meta.story({
  args: { association: { ...ASSOCIATION_CNAMUS_MOCK, bankAccount: null } },
})

WithoutBankAccount.test(
  "should require the other bank account fields when only the holder name is filled",
  async ({ canvas, userEvent, args }) => {
    // Arrange - Given
    await userEvent.type(await canvas.findByLabelText(HOLDER_NAME_LABEL), BANK_ACCOUNT.holderName)

    // Act - When
    await userEvent.click(await canvas.findByRole("button", { name: SAVE_LABEL }))

    // Assert - Then
    const expected = [IBAN_REQUIRED_MESSAGE, BIC_REQUIRED_MESSAGE]
    const output = getAlertMessages(await canvas.findAllByRole("alert"))
    await expect(output).toEqual(expected)
    await expect(args.onSave).not.toHaveBeenCalled()
  },
)

WithoutBankAccount.test(
  "should require the other bank account fields when only the IBAN is filled",
  async ({ canvas, userEvent, args }) => {
    // Arrange - Given
    await userEvent.type(await canvas.findByLabelText(IBAN_LABEL), BANK_ACCOUNT.iban)

    // Act - When
    await userEvent.click(await canvas.findByRole("button", { name: SAVE_LABEL }))

    // Assert - Then
    const expected = [HOLDER_NAME_REQUIRED_MESSAGE, BIC_REQUIRED_MESSAGE]
    const output = getAlertMessages(await canvas.findAllByRole("alert"))
    await expect(output).toEqual(expected)
    await expect(args.onSave).not.toHaveBeenCalled()
  },
)

WithoutBankAccount.test(
  "should require the other bank account fields when only the BIC is filled",
  async ({ canvas, userEvent, args }) => {
    // Arrange - Given
    await userEvent.type(await canvas.findByLabelText(BIC_LABEL), BANK_ACCOUNT.bic)

    // Act - When
    await userEvent.click(await canvas.findByRole("button", { name: SAVE_LABEL }))

    // Assert - Then
    const expected = [HOLDER_NAME_REQUIRED_MESSAGE, IBAN_REQUIRED_MESSAGE]
    const output = getAlertMessages(await canvas.findAllByRole("alert"))
    await expect(output).toEqual(expected)
    await expect(args.onSave).not.toHaveBeenCalled()
  },
)

WithoutBankAccount.test(
  "should save a complete bank account, and ask for no confirmation",
  async ({ canvas, userEvent, args }) => {
    // Arrange - Given
    await userEvent.type(await canvas.findByLabelText(HOLDER_NAME_LABEL), BANK_ACCOUNT.holderName)
    await userEvent.type(await canvas.findByLabelText(IBAN_LABEL), BANK_ACCOUNT.iban)
    await userEvent.type(await canvas.findByLabelText(BIC_LABEL), BANK_ACCOUNT.bic)

    // Act - When
    await userEvent.click(await canvas.findByRole("button", { name: SAVE_LABEL }))

    // Assert - Then
    const expected = BANK_ACCOUNT
    await expect(args.onSave).toHaveBeenCalledWith(
      expect.objectContaining({ bankAccount: expected }),
    )
    await expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  },
)

WithoutBankAccount.test(
  "should save another change without a bank account, and ask for no confirmation",
  async ({ canvas, userEvent, args }) => {
    // Arrange - Given
    await userEvent.type(await canvas.findByLabelText(NAME_LABEL), " Strasbourg")

    // Act - When
    await userEvent.click(await canvas.findByRole("button", { name: SAVE_LABEL }))

    // Assert - Then
    const expected = null
    await expect(args.onSave).toHaveBeenCalledWith(
      expect.objectContaining({ bankAccount: expected }),
    )
    await expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  },
)

export const WithoutAddress = meta.story({
  args: { association: { ...ASSOCIATION_CNAMUS_MOCK, address: null } },
})

WithoutAddress.test("should start with every address field empty", async ({ canvas }) => {
  // Arrange - Given
  const countryCombobox = await canvas.findByLabelText(COUNTRY_LABEL)

  // Act - When
  const output = countryCombobox

  // Assert - Then
  const expected = COUNTRY_EMPTY_NAME
  await expect(output).toHaveAccessibleName(expected)
  await expect(await canvas.findByLabelText(STREET_LABEL)).toHaveValue("")
  await expect(await canvas.findByLabelText(ZIP_CODE_LABEL)).toHaveValue("")
  await expect(await canvas.findByLabelText(CITY_LABEL)).toHaveValue("")
})

WithoutAddress.test(
  "should disable saving again once the only change to the address is emptied",
  async ({ canvas, userEvent }) => {
    // Arrange - Given
    const streetInput = await canvas.findByLabelText(STREET_LABEL)
    const saveButton = await canvas.findByRole("button", { name: SAVE_LABEL })
    await userEvent.type(streetInput, ADDRESS.street)
    await expect(saveButton).toBeEnabled()

    // Act - When
    await userEvent.clear(streetInput)

    // Assert - Then
    const expected = 0
    await expect(saveButton).toBeDisabled()
    await expect(canvas.queryAllByRole("alert")).toHaveLength(expected)
  },
)

WithoutAddress.test(
  "should require the other address fields when only the street is filled, and stop once it is emptied",
  async ({ canvas, userEvent, args }) => {
    // Arrange - Given
    const streetInput = await canvas.findByLabelText(STREET_LABEL)
    await userEvent.type(streetInput, ADDRESS.street)

    // Act - When
    await userEvent.click(await canvas.findByRole("button", { name: SAVE_LABEL }))

    // Assert - Then
    const expected = [ZIP_CODE_REQUIRED_MESSAGE, CITY_REQUIRED_MESSAGE, COUNTRY_REQUIRED_MESSAGE]
    const output = getAlertMessages(await canvas.findAllByRole("alert"))
    await expect(output).toEqual(expected)
    await expect(args.onSave).not.toHaveBeenCalled()
    await waitFor(async () => {
      await expect(await canvas.findByLabelText(ZIP_CODE_LABEL)).toHaveFocus()
    })
    await userEvent.clear(streetInput)
    await expect(canvas.queryAllByRole("alert")).toHaveLength(0)
  },
)

WithoutAddress.test(
  "should require the other address fields when only the country is selected",
  async ({ canvas, userEvent, args }) => {
    // Arrange - Given
    await userEvent.click(await canvas.findByLabelText(COUNTRY_LABEL))
    await userEvent.click(await screen.findByRole("option", { name: COUNTRY_NAME }))

    // Act - When
    await userEvent.click(await canvas.findByRole("button", { name: SAVE_LABEL }))

    // Assert - Then
    const expected = [STREET_REQUIRED_MESSAGE, ZIP_CODE_REQUIRED_MESSAGE, CITY_REQUIRED_MESSAGE]
    const output = getAlertMessages(await canvas.findAllByRole("alert"))
    await expect(output).toEqual(expected)
    await expect(args.onSave).not.toHaveBeenCalled()
  },
)

WithoutAddress.test("should save a complete address", async ({ canvas, userEvent, args }) => {
  // Arrange - Given
  await userEvent.type(await canvas.findByLabelText(STREET_LABEL), ADDRESS.street)
  await userEvent.type(await canvas.findByLabelText(ZIP_CODE_LABEL), ADDRESS.zipCode)
  await userEvent.type(await canvas.findByLabelText(CITY_LABEL), ADDRESS.city)
  await userEvent.click(await canvas.findByLabelText(COUNTRY_LABEL))
  await userEvent.click(await screen.findByRole("option", { name: COUNTRY_NAME }))

  // Act - When
  await userEvent.click(await canvas.findByRole("button", { name: SAVE_LABEL }))

  // Assert - Then
  const expected = {
    name: ASSOCIATION_CNAMUS_MOCK.name,
    siret: ASSOCIATION_CNAMUS_MOCK.siret,
    address: ADDRESS,
    bankAccount: ASSOCIATION_CNAMUS_MOCK.bankAccount,
  }
  await expect(args.onSave).toHaveBeenCalledWith(expected)
})

export const Create = meta.story({
  args: { association: ASSOCIATION_EMPTY },
})

Create.test("should start with every field empty, with nothing to save", async ({ canvas }) => {
  // Arrange - Given
  const inputs = await canvas.findAllByRole("textbox")

  // Act - When
  const output = inputs.map((input) => {
    return (input as HTMLInputElement).value
  })

  // Assert - Then
  const expected = inputs.map(() => {
    return ""
  })
  await expect(output).toEqual(expected)
  await expect(await canvas.findByLabelText(COUNTRY_LABEL)).toHaveAccessibleName(COUNTRY_EMPTY_NAME)
  await expect(await canvas.findByRole("button", { name: SAVE_LABEL })).toBeDisabled()
})

Create.test(
  "should create an association with only a name, and ask for no confirmation",
  async ({ canvas, userEvent, args }) => {
    // Arrange - Given
    await userEvent.type(await canvas.findByLabelText(NAME_LABEL), ASSOCIATION_CNAMUS_MOCK.name)

    // Act - When
    await userEvent.click(await canvas.findByRole("button", { name: SAVE_LABEL }))

    // Assert - Then
    const expected = {
      name: ASSOCIATION_CNAMUS_MOCK.name,
      siret: null,
      address: null,
      bankAccount: null,
    }
    await expect(args.onSave).toHaveBeenCalledWith(expected)
    await expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  },
)

Create.test("should require the name, without creating", async ({ canvas, userEvent, args }) => {
  // Arrange - Given
  await userEvent.type(await canvas.findByLabelText(SIRET_LABEL), ASSOCIATION_CNAMUS_MOCK.siret)

  // Act - When
  await userEvent.click(await canvas.findByRole("button", { name: SAVE_LABEL }))

  // Assert - Then
  const expected = "Nom est obligatoire."
  await expect(await canvas.findByRole("alert")).toHaveTextContent(expected)
  await expect(args.onSave).not.toHaveBeenCalled()
})

const AssociationFormSaved: React.FC<AssociationFormUIProps> = (props) => {
  const [association, setAssociation] = useState(props.association)

  return (
    <AssociationFormUI
      {...props}
      association={association}
      onSave={async (associationEdited) => {
        const isSaved = await props.onSave(associationEdited)
        setAssociation(associationEdited)
        return isSaved
      }}
    />
  )
}

export const Saved = meta.story({
  render: (args) => {
    return <AssociationFormSaved {...args} />
  },
})

Saved.test(
  "should keep the SIRET as typed, save it without its spaces, then show it grouped",
  async ({ canvas, userEvent, args }) => {
    // Arrange - Given
    const siretInput = await canvas.findByLabelText(SIRET_LABEL)
    const siretTyped = "5394 0213 1000 04"
    await userEvent.clear(siretInput)
    await userEvent.type(siretInput, siretTyped)
    await expect(siretInput).toHaveValue(siretTyped)

    // Act - When
    await userEvent.click(await canvas.findByRole("button", { name: SAVE_LABEL }))

    // Assert - Then
    const expected = {
      name: ASSOCIATION_CNAMUS_MOCK.name,
      siret: ASSOCIATION_ADECAWEB_MOCK.siret,
      address: ASSOCIATION_CNAMUS_MOCK.address,
      bankAccount: ASSOCIATION_CNAMUS_MOCK.bankAccount,
    }
    await expect(args.onSave).toHaveBeenCalledWith(expected)
    await waitFor(async () => {
      await expect(siretInput).toHaveValue(formatSIRET(expected.siret))
    })
  },
)

Saved.test(
  "should not ask for confirmation again once the bank account is removed",
  async ({ canvas, userEvent, args }) => {
    // Arrange - Given
    const saveButton = await canvas.findByRole("button", { name: SAVE_LABEL })
    await clearBankAccount({ canvas, userEvent })
    await userEvent.click(saveButton)
    await userEvent.click(await screen.findByRole("button", { name: REMOVE_LABEL }))
    await waitFor(async () => {
      await expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
      await expect(saveButton).toBeDisabled()
    })
    await userEvent.type(await canvas.findByLabelText(NAME_LABEL), " Strasbourg")

    // Act - When
    await userEvent.click(saveButton)

    // Assert - Then
    const expected = 2
    await expect(args.onSave).toHaveBeenCalledTimes(expected)
    await expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  },
)

const AssociationFormInConflict: React.FC<AssociationFormUIProps> = (props) => {
  const [conflict, setConflict] = useState<AssociationFormUIProps["conflict"]>(null)

  return (
    <AssociationFormUI
      {...props}
      conflict={conflict}
      onSave={async (association) => {
        await props.onSave(association)
        setConflict({ fields: ["name", "siret"], association })
        return false
      }}
    />
  )
}

export const AlreadyUsed = meta.story({
  render: (args) => {
    return <AssociationFormInConflict {...args} />
  },
})

AlreadyUsed.test(
  "should show each field already used, and focus the first one",
  async ({ canvas, userEvent }) => {
    // Arrange - Given
    const nameInput = await canvas.findByLabelText(NAME_LABEL)
    await userEvent.type(nameInput, " Strasbourg")

    // Act - When
    await userEvent.click(await canvas.findByRole("button", { name: SAVE_LABEL }))

    // Assert - Then
    const expected = [NAME_ALREADY_USED_MESSAGE, SIRET_ALREADY_USED_MESSAGE]
    const output = getAlertMessages(await canvas.findAllByRole("alert"))
    await expect(output).toEqual(expected)
    await waitFor(async () => {
      await expect(nameInput).toHaveFocus()
    })
  },
)

AlreadyUsed.test(
  "should remove the error of a field once it is edited, keep the other, and let the user save again",
  async ({ canvas, userEvent, args }) => {
    // Arrange - Given
    const nameInput = await canvas.findByLabelText(NAME_LABEL)
    const saveButton = await canvas.findByRole("button", { name: SAVE_LABEL })
    await userEvent.type(nameInput, " Strasbourg")
    await userEvent.click(saveButton)
    await canvas.findAllByRole("alert")

    // Act - When
    await userEvent.type(nameInput, " 2")

    // Assert - Then
    const expected = SIRET_ALREADY_USED_MESSAGE
    await expect(await canvas.findByRole("alert")).toHaveTextContent(expected)
    await userEvent.click(saveButton)
    await expect(args.onSave).toHaveBeenLastCalledWith({
      name: "CNAMUS Strasbourg 2",
      siret: ASSOCIATION_CNAMUS_MOCK.siret,
      address: ASSOCIATION_CNAMUS_MOCK.address,
      bankAccount: ASSOCIATION_CNAMUS_MOCK.bankAccount,
    })
  },
)

AlreadyUsed.test(
  "should close the confirmation and focus the first field already used when removing the bank account is refused",
  async ({ canvas, userEvent }) => {
    // Arrange - Given
    const nameInput = await canvas.findByLabelText(NAME_LABEL)
    await clearBankAccount({ canvas, userEvent })
    await userEvent.click(await canvas.findByRole("button", { name: SAVE_LABEL }))

    // Act - When
    await userEvent.click(await screen.findByRole("button", { name: REMOVE_LABEL }))

    // Assert - Then
    const expected = [NAME_ALREADY_USED_MESSAGE, SIRET_ALREADY_USED_MESSAGE]
    await waitFor(async () => {
      await expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    })
    const output = getAlertMessages(await canvas.findAllByRole("alert"))
    await expect(output).toEqual(expected)
    await waitFor(async () => {
      await expect(nameInput).toHaveFocus()
    })
  },
)
