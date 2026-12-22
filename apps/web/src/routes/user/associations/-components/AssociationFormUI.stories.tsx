import {
  ASSOCIATION_NAME_MIN_LENGTH,
  AssociationCreateZodObject,
  formatSIRET,
} from "@repo/models/Association"
import { ASSOCIATION_ADECAWEB_MOCK, ASSOCIATION_CNAMUS_MOCK } from "@repo/models/mock/Association"
import { useState } from "react"
import { expect, fireEvent, fn, screen, waitFor } from "storybook/test"
import { preview } from "../../../../../.storybook/preview.tsx"
import type { AssociationFormUIProps } from "./AssociationFormUI.tsx"
import { AssociationFormUI } from "./AssociationFormUI.tsx"
import { ASSOCIATION_EMPTY } from "./associationFormValues.ts"

const NAME_LABEL = /Nom/u
const SLUG_LABEL = /^(?:\* )?Identifiant$/u
const SIRET_LABEL = "SIRET"
const MEMBERSHIP_FEE_LABEL = /Cotisation annuelle/u
const OVERDRAFT_LIMIT_LABEL = /Découvert autorisé/u
const DEFAULT_VAT_RATE_LABEL = /TVA par défaut/u
const LOGO_URL_LABEL = "URL du logo"
const PRIMARY_COLOR_LABEL = "Couleur principale"
const COLOR_PICKER_LABEL = "Choisir une couleur"
const STREET_LABEL = /Rue/u
const ZIP_CODE_LABEL = /Code postal/u
const CITY_LABEL = /Ville/u
const COUNTRY_LABEL = /Pays/u
const SAVE_LABEL = "Enregistrer"
const CANCEL_LABEL = "Annuler"

const SIRET_INVALID_MESSAGE = "SIRET invalide. Il contient 14 chiffres."
const NAME_ALREADY_USED_MESSAGE = "Ce nom est déjà utilisé."
const SIRET_ALREADY_USED_MESSAGE = "Ce SIRET est déjà utilisé."

const PRICE_INVALID_MESSAGE = "Saisissez un montant positif, avec 2 décimales au maximum."

const STREET_REQUIRED_MESSAGE = "Rue est obligatoire."
const ZIP_CODE_REQUIRED_MESSAGE = "Code postal est obligatoire."
const CITY_REQUIRED_MESSAGE = "Ville est obligatoire."
const COUNTRY_REQUIRED_MESSAGE = "Pays est obligatoire."

const { address: ADDRESS } = ASSOCIATION_CNAMUS_MOCK
const ASSOCIATION = AssociationCreateZodObject.parse(ASSOCIATION_CNAMUS_MOCK)
const COUNTRY_NAME = "France"
const COUNTRY_EMPTY_NAME = "Aucun"

const getAlertMessages = (alerts: HTMLElement[]): Array<string | null> => {
  return alerts.map((alert) => {
    return alert.textContent
  })
}

const meta = preview.meta({
  title: "Association/AssociationFormUI",
  component: AssociationFormUI,
  args: {
    association: ASSOCIATION_CNAMUS_MOCK,
    isSlugEditable: false,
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
      ...ASSOCIATION,
      name: "CNAMUS Strasbourg",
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
      ...ASSOCIATION,
      siret: null,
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

AssociationForm.test("should show the slug without letting it change", async ({ canvas }) => {
  // Arrange - Given
  const slugInput = await canvas.findByLabelText(SLUG_LABEL)

  // Act - When
  const output = slugInput

  // Assert - Then
  const expected = ASSOCIATION_CNAMUS_MOCK.slug
  await expect(output).toHaveValue(expected)
  await expect(output).toHaveAttribute("readonly")
})

AssociationForm.test(
  "should show the saved amounts and VAT rate the French way",
  async ({ canvas }) => {
    // Arrange - Given
    const labels = [MEMBERSHIP_FEE_LABEL, OVERDRAFT_LIMIT_LABEL, DEFAULT_VAT_RATE_LABEL]

    // Act - When
    const output = await Promise.all(
      labels.map(async (label) => {
        const input = await canvas.findByLabelText<HTMLInputElement>(label)
        return input.value
      }),
    )

    // Assert - Then
    const expected = ["11,00", "0,00", "20"]
    await expect(output).toEqual(expected)
  },
)

AssociationForm.test(
  "should save the amounts in cents and the VAT rate as a ratio, typed with a comma or a point",
  async ({ canvas, userEvent, args }) => {
    // Arrange - Given
    const valueByLabel = [
      [MEMBERSHIP_FEE_LABEL, "12,5"],
      [OVERDRAFT_LIMIT_LABEL, "19.99"],
      [DEFAULT_VAT_RATE_LABEL, "5,5"],
    ] as const
    for (const [label, value] of valueByLabel) {
      const input = await canvas.findByLabelText(label)
      await userEvent.clear(input)
      await userEvent.type(input, value)
    }

    // Act - When
    await userEvent.click(await canvas.findByRole("button", { name: SAVE_LABEL }))

    // Assert - Then
    const expected = {
      ...ASSOCIATION,
      membershipFee: { cents: 12_50, currency: "EUR" },
      overdraftLimit: { cents: 19_99, currency: "EUR" },
      defaultVatRate: 0.055,
    }
    await expect(args.onSave).toHaveBeenCalledWith(expected)
  },
)

AssociationForm.test(
  "should refuse a fraction of a cent, a negative amount, a VAT rate over 100 % and an empty amount",
  async ({ canvas, userEvent, args }) => {
    // Arrange - Given
    const membershipFeeInput = await canvas.findByLabelText(MEMBERSHIP_FEE_LABEL)
    const overdraftLimitInput = await canvas.findByLabelText(OVERDRAFT_LIMIT_LABEL)
    const defaultVatRateInput = await canvas.findByLabelText(DEFAULT_VAT_RATE_LABEL)
    await userEvent.clear(membershipFeeInput)
    await userEvent.type(membershipFeeInput, "10,005")
    await userEvent.clear(overdraftLimitInput)
    await userEvent.type(overdraftLimitInput, "-5")
    await userEvent.clear(defaultVatRateInput)
    await userEvent.type(defaultVatRateInput, "100,5")

    // Act - When
    await userEvent.click(await canvas.findByRole("button", { name: SAVE_LABEL }))

    // Assert - Then
    const expected = [
      PRICE_INVALID_MESSAGE,
      PRICE_INVALID_MESSAGE,
      "Saisissez un pourcentage entre 0 et 100.",
    ]
    const output = getAlertMessages(await canvas.findAllByRole("alert"))
    await expect(output).toEqual(expected)
    await userEvent.clear(membershipFeeInput)
    await expect((await canvas.findAllByRole("alert"))[0]).toHaveTextContent(
      "Cotisation annuelle est obligatoire.",
    )
    await expect(args.onSave).not.toHaveBeenCalled()
  },
)

AssociationForm.test(
  "should save an association without a logo nor a color once they are emptied",
  async ({ canvas, userEvent, args }) => {
    // Arrange - Given
    await userEvent.clear(await canvas.findByLabelText(LOGO_URL_LABEL))
    await userEvent.clear(await canvas.findByLabelText(PRIMARY_COLOR_LABEL))

    // Act - When
    await userEvent.click(await canvas.findByRole("button", { name: SAVE_LABEL }))

    // Assert - Then
    const expected = { ...ASSOCIATION, logoUrl: null, primaryColor: null }
    await expect(args.onSave).toHaveBeenCalledWith(expected)
  },
)

AssociationForm.test("should fill the color picked by the user", async ({ canvas }) => {
  // Arrange - Given
  const expected = "#e4572e"

  // Act - When
  await fireEvent.change(await canvas.findByLabelText(COLOR_PICKER_LABEL), {
    target: { value: expected },
  })

  // Assert - Then
  const output = await canvas.findByLabelText(PRIMARY_COLOR_LABEL)
  await expect(output).toHaveValue(expected)
})

AssociationForm.test(
  "should show the errors of a logo without a web address and of a named color",
  async ({ canvas, userEvent, args }) => {
    // Arrange - Given
    const logoUrlInput = await canvas.findByLabelText(LOGO_URL_LABEL)
    const primaryColorInput = await canvas.findByLabelText(PRIMARY_COLOR_LABEL)
    await userEvent.clear(logoUrlInput)
    await userEvent.type(logoUrlInput, "logo.png")
    await userEvent.clear(primaryColorInput)
    await userEvent.type(primaryColorInput, "bleu")

    // Act - When
    await userEvent.click(await canvas.findByRole("button", { name: SAVE_LABEL }))

    // Assert - Then
    const expected = [
      "URL invalide. Elle commence par http:// ou https://.",
      "Couleur invalide. Exemple : #0B5FFF.",
    ]
    const output = getAlertMessages(await canvas.findAllByRole("alert"))
    await expect(output).toEqual(expected)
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
      ...ASSOCIATION,
      address: null,
    }
    await expect(args.onSave).toHaveBeenCalledWith(expected)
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
    ...ASSOCIATION,
    address: ADDRESS,
  }
  await expect(args.onSave).toHaveBeenCalledWith(expected)
})

export const Create = meta.story({
  args: { association: ASSOCIATION_EMPTY, isSlugEditable: true },
})

Create.test("should start with only the amounts filled, at zero", async ({ canvas }) => {
  // Arrange - Given
  const inputs = await canvas.findAllByRole("textbox")

  // Act - When
  const output = inputs.flatMap((input) => {
    const { name, value } = input as HTMLInputElement
    return value === "" ? [] : [[name, value]]
  })

  // Assert - Then
  const expected = [
    ["membershipFee", "0,00"],
    ["overdraftLimit", "0,00"],
    ["defaultVatRate", "0"],
  ]
  await expect(output).toEqual(expected)
  await expect(await canvas.findByLabelText(COUNTRY_LABEL)).toHaveAccessibleName(COUNTRY_EMPTY_NAME)
  await expect(await canvas.findByRole("button", { name: SAVE_LABEL })).toBeDisabled()
})

Create.test(
  "should create an association with only a name, identified by a slug derived from it",
  async ({ canvas, userEvent, args }) => {
    // Arrange - Given
    await userEvent.type(await canvas.findByLabelText(NAME_LABEL), "Bureau des Élèves")

    // Act - When
    await userEvent.click(await canvas.findByRole("button", { name: SAVE_LABEL }))

    // Assert - Then
    const expected = {
      ...ASSOCIATION_EMPTY,
      name: "Bureau des Élèves",
      slug: "bureau-des-eleves",
    }
    await expect(args.onSave).toHaveBeenCalledWith(expected)
  },
)

Create.test(
  "should keep the slug the user typed when the name changes afterwards",
  async ({ canvas, userEvent }) => {
    // Arrange - Given
    const nameInput = await canvas.findByLabelText(NAME_LABEL)
    const slugInput = await canvas.findByLabelText(SLUG_LABEL)
    await userEvent.type(nameInput, "Bureau des Élèves")
    await userEvent.clear(slugInput)
    await userEvent.type(slugInput, "bde")

    // Act - When
    await userEvent.type(nameInput, " Strasbourg")

    // Assert - Then
    const expected = "bde"
    await expect(slugInput).toHaveValue(expected)
  },
)

Create.test(
  "should show the error of a slug with spaces or capital letters once the field is left",
  async ({ canvas, userEvent }) => {
    // Arrange - Given
    await userEvent.type(await canvas.findByLabelText(SLUG_LABEL), "Mon BDE")

    // Act - When
    await userEvent.tab()

    // Assert - Then
    const output = (await canvas.findByRole("alert")).textContent
    const expected =
      "Identifiant invalide. Il contient des lettres minuscules sans accent, des chiffres et des tirets simples."
    await expect(output).toBe(expected)
  },
)

Create.test(
  "should require the name and the slug, without creating",
  async ({ canvas, userEvent, args }) => {
    // Arrange - Given
    await userEvent.type(await canvas.findByLabelText(SIRET_LABEL), ASSOCIATION_CNAMUS_MOCK.siret)

    // Act - When
    await userEvent.click(await canvas.findByRole("button", { name: SAVE_LABEL }))

    // Assert - Then
    const expected = ["Nom est obligatoire.", "Identifiant est obligatoire."]
    const output = getAlertMessages(await canvas.findAllByRole("alert"))
    await expect(output).toEqual(expected)
    await expect(args.onSave).not.toHaveBeenCalled()
  },
)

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
      ...ASSOCIATION,
      siret: ASSOCIATION_ADECAWEB_MOCK.siret,
    }
    await expect(args.onSave).toHaveBeenCalledWith(expected)
    await waitFor(async () => {
      await expect(siretInput).toHaveValue(formatSIRET(expected.siret))
    })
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
      ...ASSOCIATION,
      name: "CNAMUS Strasbourg 2",
    })
  },
)
