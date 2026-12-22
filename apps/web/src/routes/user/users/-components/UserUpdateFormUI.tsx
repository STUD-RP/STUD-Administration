import type { AssociationSummary } from "@repo/models/Association"
import type { UserGetOutput, UserInfo, UserUpdate } from "@repo/models/AuthUser"
import { UserUpdateZodObject } from "@repo/models/AuthUser"
import { useSelector } from "@tanstack/react-form"
import { Info } from "lucide-react"
import { useTranslations } from "use-intl"
import { FormActions } from "../../../../Design/Form/FormActions.tsx"
import { FormField, FormFieldLabel } from "../../../../Design/Form/FormField.tsx"
import { FormInput } from "../../../../Design/Form/FormInput.tsx"
import { FormSectionCard, FormSectionRow } from "../../../../Design/Form/FormSectionCard.tsx"
import { useFormZodI18n } from "../../../../Hook/useFormZodI18n.ts"
import type { UseInfiniteSearchOutput } from "../../../../Hook/useInfiniteSearch.ts"
import { UserAccessFormSection } from "./UserAccessFormSection.tsx"

export interface UserUpdateFormUIProps {
  user: UserGetOutput
  associationSearch: UseInfiniteSearchOutput<AssociationSummary>
  authenticatedUser: Pick<UserInfo, "role">
  onUpdate: (userUpdate: UserUpdate) => Promise<boolean>
}

export const UserUpdateFormUI: React.FC<UserUpdateFormUIProps> = (props) => {
  const { user, associationSearch, authenticatedUser, onUpdate } = props
  const t = useTranslations()

  const canUpdateUsers = authenticatedUser.role === "superAdministrator"
  const isReadOnly = !canUpdateUsers || user.role === "superAdministrator"

  const form = useFormZodI18n({
    schema: UserUpdateZodObject,
    getFieldNameLabel: () => {
      return t("User.associations.label")
    },
    defaultValues: {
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
      {canUpdateUsers ? (
        <></>
      ) : (
        <p className="text-sm text-content-secondary">{t("User.update.readOnly")}</p>
      )}

      <FormSectionCard title={t("User.sections.identity")} icon={<Info size={18} />}>
        <FormSectionRow className="lg:grid-cols-2">
          <FormField>
            <FormFieldLabel htmlFor="displayName">{t("User.displayName.label")}</FormFieldLabel>
            <FormInput id="displayName" value={user.displayName} readOnly />
          </FormField>

          <FormField>
            <FormFieldLabel htmlFor="email">{t("User.email.label")}</FormFieldLabel>
            <FormInput id="email" type="email" value={user.email ?? ""} readOnly />
          </FormField>
        </FormSectionRow>
        <p className="text-sm text-content-secondary">{t("User.update.identity")}</p>
      </FormSectionCard>

      <form.Field name="associationIds">
        {(associationIdsField) => {
          return (
            <UserAccessFormSection
              role={user.role}
              associationIdsField={associationIdsField}
              associationsAssigned={user.associations}
              associationSearch={associationSearch}
              isAssociationMandatory={false}
              isReadOnly={isReadOnly}
            />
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
