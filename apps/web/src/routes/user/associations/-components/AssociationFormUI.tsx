import type {
  AssociationConflictErrorData,
  AssociationCreate,
  AssociationUniqueField,
} from "@repo/models/Association"
import {
  ASSOCIATION_SLUG_MAX_LENGTH,
  AssociationZod,
  getAssociationSlugSuggestion,
} from "@repo/models/Association"
import { useSelector } from "@tanstack/react-form"
import { Coins, Info, MapPin, Palette } from "lucide-react"
import { useLocale, useTranslations } from "use-intl"
import { Combobox } from "../../../../Design/Combobox/Combobox.tsx"
import { FormActions } from "../../../../Design/Form/FormActions.tsx"
import { FormField, FormFieldError, FormFieldLabel } from "../../../../Design/Form/FormField.tsx"
import { FormInputField } from "../../../../Design/Form/FormInputField.tsx"
import { FormSectionCard, FormSectionRow } from "../../../../Design/Form/FormSectionCard.tsx"
import {
  focusFirstInvalidField,
  getIsFieldErrorVisible,
  handleFieldChangeAndLeave,
  useFormZodI18n,
} from "../../../../Hook/useFormZodI18n.ts"
import { AssociationColorField } from "./AssociationColorField.tsx"
import { AssociationPriceField, AssociationRateField } from "./AssociationDecimalFields.tsx"
import { AssociationFormZodObject, getAssociationFormValues } from "./associationFormValues.ts"
import { getIsGroupEmpty } from "./getNullWhenEmptyZod.ts"
import { useAssociationFieldMessages } from "./useAssociationFieldMessages.ts"
import { useCountryItems } from "./useCountryItems.tsx"

export interface AssociationConflict extends AssociationConflictErrorData {
  association: Partial<Pick<AssociationCreate, AssociationUniqueField>>
}

export interface AssociationFormUIProps {
  association: AssociationCreate
  isSlugEditable: boolean
  conflict: AssociationConflict | null
  onSave: (association: AssociationCreate) => Promise<boolean>
}

export const AssociationFormUI: React.FC<AssociationFormUIProps> = (props) => {
  const { association, isSlugEditable, conflict, onSave } = props
  const t = useTranslations()
  const i18nLocale = useLocale()
  const countryItems = useCountryItems()
  const { getFieldNameLabel, getFieldInvalidMessage } = useAssociationFieldMessages()

  const form = useFormZodI18n({
    schema: AssociationFormZodObject,
    getFieldNameLabel,
    getFieldInvalidMessage,
    defaultValues: getAssociationFormValues(association, i18nLocale),
    onSubmit: async ({ value, formApi }) => {
      const associationEdited = AssociationFormZodObject.parse(value)
      const isSaved = await onSave(associationEdited)
      if (isSaved) {
        formApi.reset(getAssociationFormValues(associationEdited, i18nLocale))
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

  const getAlreadyUsedMessage = (
    fieldName: AssociationUniqueField,
    value: string,
  ): string | undefined => {
    if (conflict == null || !conflict.fields.includes(fieldName)) {
      return undefined
    }
    const isAlreadyUsed =
      AssociationZod[fieldName].safeParse(value).data === conflict.association[fieldName]
    return isAlreadyUsed ? t(`Association.${fieldName}.alreadyUsed`) : undefined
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
        <FormSectionRow>
          <form.Field name="name">
            {(field) => {
              return (
                <FormInputField
                  field={{
                    name: field.name,
                    state: field.state,
                    handleBlur: field.handleBlur,
                    handleChange: (name) => {
                      const isSlugSuggested =
                        form.getFieldValue("slug") ===
                        getAssociationSlugSuggestion(field.state.value)
                      field.handleChange(name)
                      if (isSlugEditable && isSlugSuggested) {
                        form.setFieldValue("slug", getAssociationSlugSuggestion(name))
                      }
                    },
                  }}
                  label={t("Association.name.label")}
                  isMandatory
                  externalError={getAlreadyUsedMessage("name", field.state.value)}
                />
              )
            }}
          </form.Field>

          <form.Field name="slug">
            {(field) => {
              return (
                <FormInputField
                  field={field}
                  label={t("Association.slug.label")}
                  description={t("Association.slug.description")}
                  isMandatory={isSlugEditable}
                  readOnly={!isSlugEditable}
                  maxLength={ASSOCIATION_SLUG_MAX_LENGTH}
                  externalError={getAlreadyUsedMessage("slug", field.state.value)}
                />
              )
            }}
          </form.Field>

          <form.Field name="siret">
            {(field) => {
              return (
                <FormInputField
                  field={field}
                  label={t("Association.siret.label")}
                  externalError={getAlreadyUsedMessage("siret", field.state.value)}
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
              <FormInputField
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
                <FormInputField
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
                <FormInputField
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

      <FormSectionCard title={t("Association.sections.finances")} icon={<Coins size={18} />}>
        <FormSectionRow>
          <form.Field name="membershipFee">
            {(field) => {
              return (
                <AssociationPriceField field={field} label={t("Association.membershipFee.label")} />
              )
            }}
          </form.Field>

          <form.Field name="overdraftLimit">
            {(field) => {
              return (
                <AssociationPriceField
                  field={field}
                  label={t("Association.overdraftLimit.label")}
                  description={t("Association.overdraftLimit.description")}
                />
              )
            }}
          </form.Field>

          <form.Field name="defaultVatRate">
            {(field) => {
              return (
                <AssociationRateField
                  field={field}
                  label={t("Association.defaultVatRate.label")}
                  description={t("Association.defaultVatRate.description")}
                />
              )
            }}
          </form.Field>
        </FormSectionRow>
      </FormSectionCard>

      <FormSectionCard title={t("Association.sections.branding")} icon={<Palette size={18} />}>
        <FormSectionRow className="lg:grid-cols-2">
          <form.Field name="logoUrl">
            {(field) => {
              return (
                <FormInputField
                  field={field}
                  label={t("Association.logoUrl.label")}
                  type="url"
                  placeholder="https://"
                />
              )
            }}
          </form.Field>

          <form.Field name="primaryColor">
            {(field) => {
              return <AssociationColorField field={field} />
            }}
          </form.Field>
        </FormSectionRow>
      </FormSectionCard>

      <FormActions
        isChanged={isChanged}
        isSubmitting={isSubmitting}
        onCancel={() => {
          form.reset()
        }}
      />
    </form>
  )
}
