import type { AssociationBankSettings } from "@repo/models/Association"
import { formatIBAN } from "@repo/models/Association"
import { ASSOCIATION_CNAMUS_BANK_SETTINGS_MOCK } from "@repo/models/mock/Association"
import { useState } from "react"
import { expect, fn, screen, waitFor, within } from "storybook/test"
import { preview } from "../../../../../.storybook/preview.tsx"
import type { AssociationBankSettingsFormUIProps } from "./AssociationBankSettingsFormUI.tsx"
import { AssociationBankSettingsFormUI } from "./AssociationBankSettingsFormUI.tsx"

const HOLDER_NAME_LABEL = "Titulaire"
const IBAN_LABEL = /IBAN/u
const BIC_LABEL = "BIC"
const MERCHANT_CODE_LABEL = /Code marchand SumUp/u
const API_KEY_LABEL = /Clé API SumUp/u
const SAVE_LABEL = "Enregistrer"
const CANCEL_LABEL = "Annuler"
const REMOVE_LABEL = "Supprimer"

const API_KEY_STORED_TEXT = "Une clé est enregistrée. Laissez vide pour la garder."
const BANK_ACCOUNT_REMOVE_TITLE = "Supprimer le compte bancaire ?"
const SUMUP_ACCOUNT_REMOVE_TITLE = "Supprimer le compte SumUp ?"
const IBAN_REQUIRED_MESSAGE = "IBAN est obligatoire."
const IBAN_INVALID_MESSAGE = "IBAN invalide."

const API_KEY = "sup_sk_new"

const { bankAccount: BANK_ACCOUNT, sumupAccount: SUMUP_ACCOUNT } =
  ASSOCIATION_CNAMUS_BANK_SETTINGS_MOCK
const SUMUP_ACCOUNT_KEPT = { ...SUMUP_ACCOUNT, apiKey: null }

const BANK_SETTINGS_EMPTY: AssociationBankSettings = { bankAccount: null, sumupAccount: null }

interface ClearFieldsInput {
  canvas: Pick<typeof screen, "findByLabelText">
  userEvent: { clear: (element: Element) => Promise<void> }
  labels: Array<string | RegExp>
}
const clearFields = async (input: ClearFieldsInput): Promise<void> => {
  const { canvas, userEvent, labels } = input
  for (const label of labels) {
    await userEvent.clear(await canvas.findByLabelText(label))
  }
}
const BANK_ACCOUNT_LABELS = [IBAN_LABEL, BIC_LABEL, HOLDER_NAME_LABEL]

const meta = preview.meta({
  title: "Association/AssociationBankSettingsFormUI",
  component: AssociationBankSettingsFormUI,
  args: {
    bankSettings: ASSOCIATION_CNAMUS_BANK_SETTINGS_MOCK,
    onSave: fn(async () => {
      return true
    }),
  },
})
export default meta

export const Stored = meta.story({})

Stored.test(
  "should show the bank account with its IBAN grouped, and only tell that an API key is stored",
  async ({ canvas }) => {
    // Arrange - Given
    const labels = [IBAN_LABEL, BIC_LABEL, HOLDER_NAME_LABEL, MERCHANT_CODE_LABEL, API_KEY_LABEL]

    // Act - When
    const output = await Promise.all(
      labels.map(async (label) => {
        const input = await canvas.findByLabelText<HTMLInputElement>(label)
        return input.value
      }),
    )

    // Assert - Then
    const expected = [
      formatIBAN(BANK_ACCOUNT.iban),
      BANK_ACCOUNT.bic,
      BANK_ACCOUNT.holderName,
      SUMUP_ACCOUNT.merchantCode,
      "",
    ]
    await expect(output).toEqual(expected)
    await expect(await canvas.findByText(API_KEY_STORED_TEXT)).toBeVisible()
  },
)

Stored.test(
  "should keep the stored API key when it is left blank, and save the IBAN without its spaces",
  async ({ canvas, userEvent, args }) => {
    // Arrange - Given
    const ibanInput = await canvas.findByLabelText(IBAN_LABEL)
    await userEvent.clear(ibanInput)
    await userEvent.type(ibanInput, "de32 66451346 0012345678")

    // Act - When
    await userEvent.click(await canvas.findByRole("button", { name: SAVE_LABEL }))

    // Assert - Then
    const expected = {
      bankAccount: { ...BANK_ACCOUNT, iban: "DE32664513460012345678" },
      sumupAccount: SUMUP_ACCOUNT_KEPT,
    }
    await expect(args.onSave).toHaveBeenCalledWith(expected)
    await expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  },
)

Stored.test(
  "should replace the API key once typed, without showing it, then empty the field",
  async ({ canvas, userEvent, args }) => {
    // Arrange - Given
    const apiKeyInput = await canvas.findByLabelText(API_KEY_LABEL)
    await userEvent.type(apiKeyInput, API_KEY)
    await expect(apiKeyInput).toHaveAttribute("type", "password")

    // Act - When
    await userEvent.click(await canvas.findByRole("button", { name: SAVE_LABEL }))

    // Assert - Then
    const expected = {
      bankAccount: BANK_ACCOUNT,
      sumupAccount: { ...SUMUP_ACCOUNT, apiKey: API_KEY },
    }
    await expect(args.onSave).toHaveBeenCalledWith(expected)
    await waitFor(async () => {
      await expect(apiKeyInput).toHaveValue("")
    })
  },
)

Stored.test("should save a bank account with only an IBAN", async ({ canvas, userEvent, args }) => {
  // Arrange - Given
  await clearFields({ canvas, userEvent, labels: [BIC_LABEL, HOLDER_NAME_LABEL] })

  // Act - When
  await userEvent.click(await canvas.findByRole("button", { name: SAVE_LABEL }))

  // Assert - Then
  const expected = {
    bankAccount: { iban: BANK_ACCOUNT.iban, bic: null, holderName: null },
    sumupAccount: SUMUP_ACCOUNT_KEPT,
  }
  await expect(args.onSave).toHaveBeenCalledWith(expected)
})

Stored.test(
  "should show the errors of an IBAN and a BIC that are invalid once the fields are left",
  async ({ canvas, userEvent }) => {
    // Arrange - Given
    const ibanInput = await canvas.findByLabelText(IBAN_LABEL)
    const bicInput = await canvas.findByLabelText(BIC_LABEL)
    await clearFields({ canvas, userEvent, labels: [IBAN_LABEL, BIC_LABEL] })
    await userEvent.type(ibanInput, "FR0430004008191000765432118")
    await userEvent.type(bicInput, "BNPAFRPPX")

    // Act - When
    await userEvent.tab()

    // Assert - Then
    const alerts = await canvas.findAllByRole("alert")
    const output = alerts.map((alert) => {
      return alert.textContent
    })
    const expected = [IBAN_INVALID_MESSAGE, "BIC invalide. Il contient 8 ou 11 caractères."]
    await expect(output).toEqual(expected)
  },
)

Stored.test(
  "should ask for confirmation before removing each account, then save without them",
  async ({ canvas, userEvent, args }) => {
    // Arrange - Given
    await clearFields({
      canvas,
      userEvent,
      labels: [...BANK_ACCOUNT_LABELS, MERCHANT_CODE_LABEL],
    })
    await userEvent.click(await canvas.findByRole("button", { name: SAVE_LABEL }))
    const bankAccountDialog = await screen.findByRole("dialog", { name: BANK_ACCOUNT_REMOVE_TITLE })
    await userEvent.click(
      await within(bankAccountDialog).findByRole("button", { name: REMOVE_LABEL }),
    )
    const sumupAccountDialog = await screen.findByRole("dialog", {
      name: SUMUP_ACCOUNT_REMOVE_TITLE,
    })
    await expect(args.onSave).not.toHaveBeenCalled()

    // Act - When
    await userEvent.click(
      await within(sumupAccountDialog).findByRole("button", { name: REMOVE_LABEL }),
    )

    // Assert - Then
    const expected = BANK_SETTINGS_EMPTY
    await waitFor(async () => {
      await expect(args.onSave).toHaveBeenCalledWith(expected)
      await expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    })
  },
)

Stored.test(
  "should save nothing, keep the values and focus the save button when cancelling the confirmation, then ask again",
  async ({ canvas, userEvent, args }) => {
    // Arrange - Given
    await clearFields({ canvas, userEvent, labels: BANK_ACCOUNT_LABELS })
    const saveButton = await canvas.findByRole("button", { name: SAVE_LABEL })
    await userEvent.click(saveButton)
    const dialog = await screen.findByRole("dialog")

    // Act - When
    await userEvent.click(await within(dialog).findByRole("button", { name: CANCEL_LABEL }))

    // Assert - Then
    const expected = ""
    await waitFor(async () => {
      await expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    })
    await expect(args.onSave).not.toHaveBeenCalled()
    await expect(await canvas.findByLabelText(IBAN_LABEL)).toHaveValue(expected)
    await waitFor(async () => {
      await expect(saveButton).toHaveFocus()
    })
    await userEvent.click(saveButton)
    await expect(await screen.findByRole("dialog")).toBeInTheDocument()
  },
)

export const Empty = meta.story({ args: { bankSettings: BANK_SETTINGS_EMPTY } })

Empty.test(
  "should require the IBAN when only the BIC is filled",
  async ({ canvas, userEvent, args }) => {
    // Arrange - Given
    await userEvent.type(await canvas.findByLabelText(BIC_LABEL), BANK_ACCOUNT.bic)

    // Act - When
    await userEvent.click(await canvas.findByRole("button", { name: SAVE_LABEL }))

    // Assert - Then
    const expected = IBAN_REQUIRED_MESSAGE
    await expect(await canvas.findByRole("alert")).toHaveTextContent(expected)
    await expect(args.onSave).not.toHaveBeenCalled()
  },
)

Empty.test(
  "should require the API key of a new SumUp account",
  async ({ canvas, userEvent, args }) => {
    // Arrange - Given
    await userEvent.type(
      await canvas.findByLabelText(MERCHANT_CODE_LABEL),
      SUMUP_ACCOUNT.merchantCode,
    )

    // Act - When
    await userEvent.click(await canvas.findByRole("button", { name: SAVE_LABEL }))

    // Assert - Then
    const expected = "Clé API SumUp est obligatoire."
    await expect(await canvas.findByRole("alert")).toHaveTextContent(expected)
    await expect(canvas.queryByText(API_KEY_STORED_TEXT)).not.toBeInTheDocument()
    await expect(args.onSave).not.toHaveBeenCalled()
  },
)

const AssociationBankSettingsFormSaved: React.FC<AssociationBankSettingsFormUIProps> = (props) => {
  const [bankSettings, setBankSettings] = useState(props.bankSettings)

  return (
    <AssociationBankSettingsFormUI
      {...props}
      bankSettings={bankSettings}
      onSave={async (bankSettingsEdited) => {
        const isSaved = await props.onSave(bankSettingsEdited)
        setBankSettings(bankSettingsEdited)
        return isSaved
      }}
    />
  )
}

export const Saved = meta.story({
  args: { bankSettings: BANK_SETTINGS_EMPTY },
  render: (args) => {
    return <AssociationBankSettingsFormSaved {...args} />
  },
})

Saved.test(
  "should tell that the API key is stored once a new SumUp account is saved, and keep it afterwards",
  async ({ canvas, userEvent, args }) => {
    // Arrange - Given
    const saveButton = await canvas.findByRole("button", { name: SAVE_LABEL })
    const merchantCodeInput = await canvas.findByLabelText(MERCHANT_CODE_LABEL)
    await userEvent.type(merchantCodeInput, SUMUP_ACCOUNT.merchantCode)
    await userEvent.type(await canvas.findByLabelText(API_KEY_LABEL), API_KEY)
    await userEvent.click(saveButton)
    await expect(await canvas.findByText(API_KEY_STORED_TEXT)).toBeVisible()
    await userEvent.type(merchantCodeInput, "2")

    // Act - When
    await userEvent.click(saveButton)

    // Assert - Then
    const expected = {
      bankAccount: null,
      sumupAccount: { merchantCode: `${SUMUP_ACCOUNT.merchantCode}2`, apiKey: null },
    }
    await expect(args.onSave).toHaveBeenLastCalledWith(expected)
  },
)
