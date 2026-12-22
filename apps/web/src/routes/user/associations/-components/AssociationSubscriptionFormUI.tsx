import type { AssociationSubscription } from "@repo/models/Association"
import { ASSOCIATION_STATUSES } from "@repo/models/Association"
import { useSelector } from "@tanstack/react-form"
import { Receipt } from "lucide-react"
import { useLocale, useTranslations } from "use-intl"
import { AssociationStatusBadge } from "../../../../DataDisplay/Association/AssociationStatusBadge/AssociationStatusBadge.tsx"
import { Combobox } from "../../../../Design/Combobox/Combobox.tsx"
import { FormActions } from "../../../../Design/Form/FormActions.tsx"
import { FormField, FormFieldLabel } from "../../../../Design/Form/FormField.tsx"
import { FormSectionCard, FormSectionRow } from "../../../../Design/Form/FormSectionCard.tsx"
import { handleFieldChangeAndLeave, useFormZodI18n } from "../../../../Hook/useFormZodI18n.ts"
import { AssociationPriceField, AssociationRateField } from "./AssociationDecimalFields.tsx"
import {
  AssociationSubscriptionFormZodObject,
  getAssociationSubscriptionFormValues,
} from "./associationSubscriptionFormValues.ts"
import { useAssociationFieldMessages } from "./useAssociationFieldMessages.ts"

export interface AssociationSubscriptionFormUIProps {
  subscription: AssociationSubscription
  isReadOnly: boolean
  onSave: (subscription: AssociationSubscription) => Promise<boolean>
}

export const AssociationSubscriptionFormUI: React.FC<AssociationSubscriptionFormUIProps> = (
  props,
) => {
  const { subscription, isReadOnly, onSave } = props
  const t = useTranslations()
  const i18nLocale = useLocale()
  const { getFieldNameLabel, getFieldInvalidMessage } = useAssociationFieldMessages()

  const form = useFormZodI18n({
    schema: AssociationSubscriptionFormZodObject,
    getFieldNameLabel,
    getFieldInvalidMessage,
    defaultValues: getAssociationSubscriptionFormValues(subscription, i18nLocale),
    onSubmit: async ({ value, formApi }) => {
      const subscriptionEdited = AssociationSubscriptionFormZodObject.parse(value)
      const isSaved = await onSave(subscriptionEdited)
      if (isSaved) {
        formApi.reset(getAssociationSubscriptionFormValues(subscriptionEdited, i18nLocale))
      }
    },
  })

  const isChanged = useSelector(form.store, (state) => {
    return !state.isDefaultValue
  })
  const isSubmitting = useSelector(form.store, (state) => {
    return state.isSubmitting
  })

  const statusItems = ASSOCIATION_STATUSES.map((status) => {
    return {
      value: status,
      label: t(`Association.status.values.${status}`),
      display: <AssociationStatusBadge status={status} />,
    }
  })

  return (
    <form
      noValidate
      onSubmit={async (event) => {
        event.preventDefault()
        await form.handleSubmit()
      }}
      className="flex flex-col gap-5"
    >
      {isReadOnly ? (
        <p className="text-sm text-content-secondary">{t("Association.subscription.readOnly")}</p>
      ) : (
        <></>
      )}

      <FormSectionCard title={t("Association.tabs.subscription")} icon={<Receipt size={18} />}>
        <FormSectionRow>
          <form.Field name="status">
            {(field) => {
              return (
                <FormField>
                  <FormFieldLabel htmlFor={field.name} isMandatory>
                    {t("Association.status.label")}
                  </FormFieldLabel>
                  <Combobox
                    id={field.name}
                    data={statusItems}
                    selectedValue={field.state.value}
                    onSelect={(status) => {
                      if (status == null) {
                        return
                      }
                      handleFieldChangeAndLeave(field, status)
                    }}
                    disabled={isReadOnly}
                  />
                </FormField>
              )
            }}
          </form.Field>

          <form.Field name="commissionRate">
            {(field) => {
              return (
                <AssociationRateField
                  field={field}
                  label={t("Association.commissionRate.label")}
                  description={t("Association.commissionRate.description")}
                  readOnly={isReadOnly}
                />
              )
            }}
          </form.Field>

          <form.Field name="hostingFee">
            {(field) => {
              return (
                <AssociationPriceField
                  field={field}
                  label={t("Association.hostingFee.label")}
                  description={t("Association.hostingFee.description")}
                  readOnly={isReadOnly}
                />
              )
            }}
          </form.Field>
        </FormSectionRow>
      </FormSectionCard>

      {isReadOnly ? (
        <></>
      ) : (
        <FormActions
          isChanged={isChanged}
          isSubmitting={isSubmitting}
          onCancel={() => {
            form.reset()
          }}
        />
      )}
    </form>
  )
}
