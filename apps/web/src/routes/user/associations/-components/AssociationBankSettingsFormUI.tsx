import type {
  AssociationBankSettings,
  AssociationBankSettingsUpdate,
} from "@repo/models/Association"
import { useSelector } from "@tanstack/react-form"
import { CreditCard, Landmark } from "lucide-react"
import { useRef, useState } from "react"
import { useTranslations } from "use-intl"
import { Dialog } from "../../../../Design/Dialog/Dialog.tsx"
import { DialogConfirmContent } from "../../../../Design/Dialog/DialogConfirmContent.tsx"
import { FormActions } from "../../../../Design/Form/FormActions.tsx"
import { FormInputField } from "../../../../Design/Form/FormInputField.tsx"
import { FormSectionCard, FormSectionRow } from "../../../../Design/Form/FormSectionCard.tsx"
import { useFormZodI18n } from "../../../../Hook/useFormZodI18n.ts"
import {
  getAssociationBankSettingsFormValues,
  getAssociationBankSettingsFormZodObject,
} from "./associationBankSettingsFormValues.ts"
import { getIsGroupEmpty } from "./getNullWhenEmptyZod.ts"
import { useAssociationFieldMessages } from "./useAssociationFieldMessages.ts"

const ASSOCIATION_ACCOUNTS = ["bankAccount", "sumupAccount"] as const satisfies Array<
  keyof AssociationBankSettings
>
type AssociationAccount = (typeof ASSOCIATION_ACCOUNTS)[number]

interface RemovalConfirmation extends PromiseWithResolvers<boolean> {
  account: AssociationAccount
}

export interface AssociationBankSettingsFormUIProps {
  bankSettings: AssociationBankSettings
  onSave: (bankSettings: AssociationBankSettingsUpdate) => Promise<boolean>
}

export const AssociationBankSettingsFormUI: React.FC<AssociationBankSettingsFormUIProps> = (
  props,
) => {
  const { bankSettings, onSave } = props
  const t = useTranslations()
  const { getFieldNameLabel, getFieldInvalidMessage } = useAssociationFieldMessages()

  const saveButtonRef = useRef<HTMLButtonElement>(null)
  const [removalConfirmation, setRemovalConfirmation] = useState<RemovalConfirmation | null>(null)

  const confirmRemoval = async (account: AssociationAccount): Promise<boolean> => {
    const confirmation = Promise.withResolvers<boolean>()
    setRemovalConfirmation({ ...confirmation, account })
    const isConfirmed = await confirmation.promise
    setRemovalConfirmation(null)
    return isConfirmed
  }

  const isSumupApiKeyStored = bankSettings.sumupAccount != null
  const AssociationBankSettingsFormZodObject = getAssociationBankSettingsFormZodObject({
    isSumupApiKeyStored,
  })

  const form = useFormZodI18n({
    schema: AssociationBankSettingsFormZodObject,
    getFieldNameLabel,
    getFieldInvalidMessage,
    defaultValues: getAssociationBankSettingsFormValues(bankSettings),
    onSubmit: async ({ value, formApi }) => {
      const bankSettingsEdited = AssociationBankSettingsFormZodObject.parse(value)
      for (const account of ASSOCIATION_ACCOUNTS) {
        const isRemoved = bankSettings[account] != null && bankSettingsEdited[account] == null
        if (isRemoved && !(await confirmRemoval(account))) {
          return
        }
      }
      const isSaved = await onSave(bankSettingsEdited)
      if (isSaved) {
        formApi.reset(getAssociationBankSettingsFormValues(bankSettingsEdited))
      }
    },
  })

  const isChanged = useSelector(form.store, (state) => {
    return !state.isDefaultValue
  })
  const isSubmitting = useSelector(form.store, (state) => {
    return state.isSubmitting
  })
  const isBankAccountMandatory = useSelector(form.store, (state) => {
    return !getIsGroupEmpty(state.values.bankAccount)
  })
  const isSumupAccountMandatory = useSelector(form.store, (state) => {
    return !getIsGroupEmpty(state.values.sumupAccount)
  })
  const isSumupApiKeyMandatory = isSumupAccountMandatory && !isSumupApiKeyStored

  return (
    <form
      noValidate
      onSubmit={async (event) => {
        event.preventDefault()
        await form.handleSubmit()
      }}
      className="flex flex-col gap-5"
    >
      <FormSectionCard title={t("Association.bankAccount.label")} icon={<Landmark size={18} />}>
        <FormSectionRow>
          <form.Field name="bankAccount.iban">
            {(field) => {
              return (
                <FormInputField
                  field={field}
                  label={t("Association.bankAccount.iban")}
                  isMandatory={isBankAccountMandatory}
                  className="tabular-nums"
                />
              )
            }}
          </form.Field>

          <form.Field name="bankAccount.bic">
            {(field) => {
              return <FormInputField field={field} label={t("Association.bankAccount.bic")} />
            }}
          </form.Field>

          <form.Field name="bankAccount.holderName">
            {(field) => {
              return (
                <FormInputField field={field} label={t("Association.bankAccount.holderName")} />
              )
            }}
          </form.Field>
        </FormSectionRow>
      </FormSectionCard>

      <FormSectionCard title={t("Association.sumupAccount.label")} icon={<CreditCard size={18} />}>
        <FormSectionRow className="lg:grid-cols-2">
          <form.Field name="sumupAccount.merchantCode">
            {(field) => {
              return (
                <FormInputField
                  field={field}
                  label={t("Association.sumupAccount.merchantCode")}
                  isMandatory={isSumupAccountMandatory}
                />
              )
            }}
          </form.Field>

          <form.Field name="sumupAccount.apiKey">
            {(field) => {
              return (
                <FormInputField
                  field={field}
                  label={t("Association.sumupAccount.apiKey")}
                  description={
                    isSumupApiKeyStored ? t("Association.sumupAccount.apiKeyStored") : undefined
                  }
                  isMandatory={isSumupApiKeyMandatory}
                  type="password"
                  autoComplete="new-password"
                />
              )
            }}
          </form.Field>
        </FormSectionRow>
      </FormSectionCard>

      {ASSOCIATION_ACCOUNTS.map((account) => {
        return (
          <Dialog
            key={account}
            open={removalConfirmation?.account === account}
            onOpenChange={() => {
              removalConfirmation?.resolve(false)
            }}
          >
            <DialogConfirmContent
              title={t(`Association.${account}.remove.title`)}
              areYouSureText={t(`Association.${account}.remove.description`)}
              variant="warning"
              isReversible
              onConfirm={() => {
                removalConfirmation?.resolve(true)
              }}
              onCloseAutoFocus={() => {
                const isFocusLost = document.activeElement === document.body
                if (isFocusLost) {
                  saveButtonRef.current?.focus()
                }
              }}
            />
          </Dialog>
        )
      })}

      <FormActions
        saveButtonRef={saveButtonRef}
        isChanged={isChanged}
        isSubmitting={isSubmitting}
        onCancel={() => {
          form.reset()
        }}
      />
    </form>
  )
}
