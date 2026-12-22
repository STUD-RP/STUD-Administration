import type {
  AssociationAddress,
  AssociationBankAccount,
  AssociationConflictErrorData,
  AssociationEditable,
  AssociationUniqueField,
} from "@repo/models/Association"
import { AssociationZod } from "@repo/models/Association"
import { useSelector } from "@tanstack/react-form"
import { Info, Landmark, MapPin } from "lucide-react"
import { useRef, useState } from "react"
import { useTranslations } from "use-intl"
import { Combobox } from "../../../../Design/Combobox/Combobox.tsx"
import { Dialog } from "../../../../Design/Dialog/Dialog.tsx"
import { DialogConfirmContent } from "../../../../Design/Dialog/DialogConfirmContent.tsx"
import { FormActions } from "../../../../Design/Form/FormActions.tsx"
import type { FormFieldErrorProps } from "../../../../Design/Form/FormField.tsx"
import { FormField, FormFieldError, FormFieldLabel } from "../../../../Design/Form/FormField.tsx"
import type { FormInputProps } from "../../../../Design/Form/FormInput.tsx"
import { FormInput } from "../../../../Design/Form/FormInput.tsx"
import { FormSectionCard, FormSectionRow } from "../../../../Design/Form/FormSectionCard.tsx"
import type { FieldErrorVisibilityMeta } from "../../../../Hook/useFormZodI18n.ts"
import {
  focusFirstInvalidField,
  getIsFieldErrorVisible,
  handleFieldChangeAndLeave,
  useFormZodI18n,
} from "../../../../Hook/useFormZodI18n.ts"
import {
  AssociationFormZodObject,
  getAssociationFormValues,
  getIsGroupEmpty,
} from "./associationFormValues.ts"
import { useCountryItems } from "./useCountryItems.tsx"

const ASSOCIATION_FIELD_LABEL_KEYS = {
  name: "Association.name.label",
  siret: "Association.siret.label",
  street: "Association.address.street",
  zipCode: "Association.address.zipCode",
  city: "Association.address.city",
  countryISO: "Association.address.countryISO",
  holderName: "Association.bankAccount.holderName",
  iban: "Association.bankAccount.iban",
  bic: "Association.bankAccount.bic",
} as const satisfies Record<
  AssociationUniqueField | keyof AssociationAddress | keyof AssociationBankAccount,
  string
>

const ASSOCIATION_FIELD_INVALID_MESSAGE_KEYS = {
  siret: "Association.siret.invalid",
  iban: "Association.bankAccount.ibanInvalid",
  bic: "Association.bankAccount.bicInvalid",
} as const satisfies Partial<Record<keyof typeof ASSOCIATION_FIELD_LABEL_KEYS, string>>

const getHasInvalidMessage = (
  fieldName: string,
): fieldName is keyof typeof ASSOCIATION_FIELD_INVALID_MESSAGE_KEYS => {
  return Object.hasOwn(ASSOCIATION_FIELD_INVALID_MESSAGE_KEYS, fieldName)
}

interface AssociationTextFieldProps extends Pick<FormInputProps, "className" | "inputMode"> {
  field: {
    name: string
    state: {
      value: string
      meta: FieldErrorVisibilityMeta & Pick<FormFieldErrorProps, "errors">
    }
    handleChange: (value: string) => void
    handleBlur: () => void
  }
  label: string
  isMandatory?: boolean
  alreadyUsedMessage?: string | null
}
const AssociationTextField: React.FC<AssociationTextFieldProps> = (props) => {
  const { field, label, isMandatory, alreadyUsedMessage, ...rest } = props

  const isInvalid = getIsFieldErrorVisible(field) || alreadyUsedMessage != null

  return (
    <FormField data-invalid={isInvalid}>
      <FormFieldLabel htmlFor={field.name} isMandatory={isMandatory}>
        {label}
      </FormFieldLabel>
      <FormInput
        id={field.name}
        name={field.name}
        type="text"
        value={field.state.value}
        onChange={(event) => {
          field.handleChange(event.target.value)
        }}
        onBlur={field.handleBlur}
        aria-invalid={isInvalid}
        {...rest}
      />
      {isInvalid ? (
        <FormFieldError
          errors={alreadyUsedMessage == null ? field.state.meta.errors : [alreadyUsedMessage]}
        />
      ) : (
        <></>
      )}
    </FormField>
  )
}

export interface AssociationConflict extends AssociationConflictErrorData {
  association: AssociationEditable
}

export interface AssociationFormUIProps {
  association: AssociationEditable
  conflict: AssociationConflict | null
  onSave: (association: AssociationEditable) => Promise<boolean>
}

export const AssociationFormUI: React.FC<AssociationFormUIProps> = (props) => {
  const { association, conflict, onSave } = props
  const t = useTranslations()
  const countryItems = useCountryItems()

  const saveButtonRef = useRef<HTMLButtonElement>(null)
  const [bankAccountRemovalConfirmation, setBankAccountRemovalConfirmation] =
    useState<PromiseWithResolvers<boolean> | null>(null)

  const confirmBankAccountRemoval = async (): Promise<boolean> => {
    const confirmation = Promise.withResolvers<boolean>()
    setBankAccountRemovalConfirmation(confirmation)
    const isConfirmed = await confirmation.promise
    setBankAccountRemovalConfirmation(null)
    return isConfirmed
  }

  const form = useFormZodI18n({
    schema: AssociationFormZodObject,
    getFieldNameLabel: (fieldName) => {
      return t(ASSOCIATION_FIELD_LABEL_KEYS[fieldName as keyof typeof ASSOCIATION_FIELD_LABEL_KEYS])
    },
    getFieldInvalidMessage: (fieldName) => {
      return getHasInvalidMessage(fieldName)
        ? t(ASSOCIATION_FIELD_INVALID_MESSAGE_KEYS[fieldName])
        : undefined
    },
    defaultValues: getAssociationFormValues(association),
    onSubmit: async ({ value, formApi }) => {
      const associationEdited = AssociationFormZodObject.parse(value)
      const isBankAccountRemoved =
        association.bankAccount != null && associationEdited.bankAccount == null
      if (isBankAccountRemoved && !(await confirmBankAccountRemoval())) {
        return
      }
      const isSaved = await onSave(associationEdited)
      if (isSaved) {
        formApi.reset(getAssociationFormValues(associationEdited))
        return
      }
      focusFirstInvalidField(Object.keys(formApi.fieldInfo))
    },
  })

  const isChanged = useSelector(form.store, (state) => {
    return !state.isDefaultValue
  })
  const isSubmitting = useSelector(form.store, (state) => {
    return state.isSubmitting
  })
  const isAddressMandatory = useSelector(form.store, (state) => {
    return !getIsGroupEmpty(state.values.address)
  })
  const isBankAccountMandatory = useSelector(form.store, (state) => {
    return !getIsGroupEmpty(state.values.bankAccount)
  })

  const getAlreadyUsedMessage = (
    fieldName: AssociationUniqueField,
    value: string,
  ): string | null => {
    if (conflict == null || !conflict.fields.includes(fieldName)) {
      return null
    }
    const isAlreadyUsed =
      AssociationZod[fieldName].safeParse(value).data === conflict.association[fieldName]
    return isAlreadyUsed ? t(`Association.${fieldName}.alreadyUsed`) : null
  }

  return (
    <form
      noValidate
      onSubmit={async (event) => {
        event.preventDefault()
        await form.handleSubmit()
      }}
      className="flex flex-col gap-5"
    >
      <FormSectionCard title={t("Association.sections.identity")} icon={<Info size={18} />}>
        <FormSectionRow className="lg:grid-cols-2">
          <form.Field name="name">
            {(field) => {
              return (
                <AssociationTextField
                  field={field}
                  label={t("Association.name.label")}
                  isMandatory
                  alreadyUsedMessage={getAlreadyUsedMessage("name", field.state.value)}
                />
              )
            }}
          </form.Field>

          <form.Field name="siret">
            {(field) => {
              return (
                <AssociationTextField
                  field={field}
                  label={t("Association.siret.label")}
                  alreadyUsedMessage={getAlreadyUsedMessage("siret", field.state.value)}
                  inputMode="numeric"
                  className="tabular-nums"
                />
              )
            }}
          </form.Field>
        </FormSectionRow>
      </FormSectionCard>

      <FormSectionCard title={t("Association.address.label")} icon={<MapPin size={18} />}>
        <form.Field name="address.street">
          {(field) => {
            return (
              <AssociationTextField
                field={field}
                label={t("Association.address.street")}
                isMandatory={isAddressMandatory}
              />
            )
          }}
        </form.Field>

        <FormSectionRow>
          <form.Field name="address.zipCode">
            {(field) => {
              return (
                <AssociationTextField
                  field={field}
                  label={t("Association.address.zipCode")}
                  isMandatory={isAddressMandatory}
                />
              )
            }}
          </form.Field>

          <form.Field name="address.city">
            {(field) => {
              return (
                <AssociationTextField
                  field={field}
                  label={t("Association.address.city")}
                  isMandatory={isAddressMandatory}
                />
              )
            }}
          </form.Field>

          <form.Field name="address.countryISO">
            {(field) => {
              const isInvalid = getIsFieldErrorVisible(field)
              return (
                <FormField data-invalid={isInvalid}>
                  <FormFieldLabel htmlFor={field.name} isMandatory={isAddressMandatory}>
                    {t("Association.address.countryISO")}
                  </FormFieldLabel>
                  <Combobox
                    id={field.name}
                    data={countryItems}
                    selectedValue={field.state.value}
                    onSelect={(countryISO) => {
                      handleFieldChangeAndLeave(field, countryISO)
                    }}
                    aria-invalid={isInvalid}
                  />
                  {isInvalid ? <FormFieldError errors={field.state.meta.errors} /> : <></>}
                </FormField>
              )
            }}
          </form.Field>
        </FormSectionRow>
      </FormSectionCard>

      <FormSectionCard title={t("Association.bankAccount.label")} icon={<Landmark size={18} />}>
        <form.Field name="bankAccount.holderName">
          {(field) => {
            return (
              <AssociationTextField
                field={field}
                label={t("Association.bankAccount.holderName")}
                isMandatory={isBankAccountMandatory}
              />
            )
          }}
        </form.Field>

        <FormSectionRow className="lg:grid-cols-2">
          <form.Field name="bankAccount.iban">
            {(field) => {
              return (
                <AssociationTextField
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
              return (
                <AssociationTextField
                  field={field}
                  label={t("Association.bankAccount.bic")}
                  isMandatory={isBankAccountMandatory}
                />
              )
            }}
          </form.Field>
        </FormSectionRow>
      </FormSectionCard>

      <Dialog
        open={bankAccountRemovalConfirmation != null}
        onOpenChange={() => {
          bankAccountRemovalConfirmation?.resolve(false)
        }}
      >
        <DialogConfirmContent
          title={t("Association.bankAccount.remove.title")}
          areYouSureText={t("Association.bankAccount.remove.description")}
          variant="warning"
          isReversible
          onConfirm={() => {
            bankAccountRemovalConfirmation?.resolve(true)
          }}
          onCloseAutoFocus={() => {
            const isFocusLost = document.activeElement === document.body
            if (isFocusLost) {
              saveButtonRef.current?.focus()
            }
          }}
        />
      </Dialog>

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
