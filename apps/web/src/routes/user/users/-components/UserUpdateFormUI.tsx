import type { AssociationSummary } from "@repo/models/Association"
import type { UserGetOutput, UserInfo, UserUpdate } from "@repo/models/AuthUser"
import { UserUpdateZodObject } from "@repo/models/AuthUser"
import { useSelector } from "@tanstack/react-form"
import { Info } from "lucide-react"
import { useTranslations } from "use-intl"
import { FormActions } from "../../../../Design/Form/FormActions.tsx"
import { FormField, FormFieldLabel } from "../../../../Design/Form/FormField.tsx"
import { FormInput } from "../../../../Design/Form/FormInput.tsx"
import { FormInputField } from "../../../../Design/Form/FormInputField.tsx"
import { FormSectionCard, FormSectionRow } from "../../../../Design/Form/FormSectionCard.tsx"
import { useFormZodI18n } from "../../../../Hook/useFormZodI18n.ts"
import type { UseInfiniteSearchOutput } from "../../../../Hook/useInfiniteSearch.ts"
import { UserAccessFormSection } from "./UserAccessFormSection.tsx"
import { USER_FIELD_LABEL_KEYS } from "./userFieldLabelKeys.ts"

export interface UserUpdateFormUIProps {
  user: UserGetOutput
  associationSearch: UseInfiniteSearchOutput<AssociationSummary>
  authenticatedUser: Pick<UserInfo, "id" | "role">
  onUpdate: (userUpdate: UserUpdate) => Promise<boolean>
}

export const UserUpdateFormUI: React.FC<UserUpdateFormUIProps> = (props) => {
  const { user, associationSearch, authenticatedUser, onUpdate } = props
  const t = useTranslations()

  const isReadOnly = authenticatedUser.role !== "superAdministrator"
  const isOwnAccount = authenticatedUser.id === user.id

  const form = useFormZodI18n({
    schema: UserUpdateZodObject,
    getFieldNameLabel: (fieldName) => {
      return t(USER_FIELD_LABEL_KEYS[fieldName as keyof UserUpdate])
    },
    defaultValues: {
      displayName: user.displayName,
      role: user.role,
      associationIds: user.associations.map((association) => {
        return association.id
      }),
    },
    onSubmit: async ({ value, formApi }) => {
      const userUpdate = UserUpdateZodObject.parse(value)
      const isUpdated = await onUpdate(userUpdate)
      if (isUpdated) {
        formApi.reset(userUpdate)
      }
    },
  })

  const isChanged = useSelector(form.store, (state) => {
    return !state.isDefaultValue
  })
  const isSubmitting = useSelector(form.store, (state) => {
    return state.isSubmitting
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
        <p className="text-sm text-content-secondary">{t("User.update.readOnly")}</p>
      ) : (
        <></>
      )}

      <FormSectionCard title={t("User.sections.identity")} icon={<Info size={18} />}>
        <FormSectionRow className="lg:grid-cols-2">
          <form.Field name="displayName">
            {(field) => {
              return (
                <FormInputField
                  field={field}
                  label={t("User.displayName.label")}
                  isMandatory
                  type="text"
                  readOnly={isReadOnly}
                />
              )
            }}
          </form.Field>

          <FormField>
            <FormFieldLabel htmlFor="email">{t("User.email.label")}</FormFieldLabel>
            <FormInput id="email" type="email" value={user.email ?? ""} readOnly />
          </FormField>
        </FormSectionRow>
      </FormSectionCard>

      <form.Field name="role">
        {(roleField) => {
          return (
            <form.Field name="associationIds">
              {(associationIdsField) => {
                return (
                  <UserAccessFormSection
                    roleField={roleField}
                    associationIdsField={associationIdsField}
                    associationsAssigned={user.associations}
                    associationSearch={associationSearch}
                    isReadOnly={isReadOnly}
                    isOwnAccount={isOwnAccount}
                  />
                )
              }}
            </form.Field>
          )
        }}
      </form.Field>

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
