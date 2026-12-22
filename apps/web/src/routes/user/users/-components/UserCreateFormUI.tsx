import type { AssociationSummary } from "@repo/models/Association"
import type { UserCreate } from "@repo/models/AuthUser"
import { UserCreateZodObject } from "@repo/models/AuthUser"
import { EmailZod } from "@repo/models/Entity"
import { useSelector } from "@tanstack/react-form"
import { Link } from "@tanstack/react-router"
import { Info, Plus, X } from "lucide-react"
import { useEffect } from "react"
import { useTranslations } from "use-intl"
import { Button } from "../../../../Design/Button/Button.tsx"
import { FormActionsContainer } from "../../../../Design/Form/FormActions.tsx"
import { FormInputField } from "../../../../Design/Form/FormInputField.tsx"
import { FormSectionCard, FormSectionRow } from "../../../../Design/Form/FormSectionCard.tsx"
import { focusFirstInvalidField, useFormZodI18n } from "../../../../Hook/useFormZodI18n.ts"
import type { UseInfiniteSearchOutput } from "../../../../Hook/useInfiniteSearch.ts"
import { UserAccessFormSection } from "./UserAccessFormSection.tsx"
import { USER_FIELD_LABEL_KEYS } from "./userFieldLabelKeys.ts"

const USER_CREATE_DEFAULT_VALUES: UserCreate = {
  displayName: "",
  email: "",
  role: "associationAdministrator",
  associationIds: [],
}

export interface UserCreateFormUIProps {
  associationSearch: UseInfiniteSearchOutput<AssociationSummary>
  emailAlreadyUsed: UserCreate["email"] | null
  onCreate: (userCreate: UserCreate) => Promise<void>
}

export const UserCreateFormUI: React.FC<UserCreateFormUIProps> = (props) => {
  const { associationSearch, emailAlreadyUsed, onCreate } = props
  const t = useTranslations()

  const form = useFormZodI18n({
    schema: UserCreateZodObject,
    getFieldNameLabel: (fieldName) => {
      return t(USER_FIELD_LABEL_KEYS[fieldName as keyof UserCreate])
    },
    defaultValues: USER_CREATE_DEFAULT_VALUES,
    onSubmit: async ({ value }) => {
      await onCreate(UserCreateZodObject.parse(value))
    },
  })

  const isSubmitting = useSelector(form.store, (state) => {
    return state.isSubmitting
  })

  useEffect(() => {
    if (emailAlreadyUsed != null) {
      focusFirstInvalidField(["email"])
    }
  }, [emailAlreadyUsed])

  return (
    <form
      noValidate
      onSubmit={async (event) => {
        event.preventDefault()
        await form.handleSubmit()
      }}
      className="flex flex-col gap-5"
    >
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
                  autoComplete="off"
                />
              )
            }}
          </form.Field>

          <form.Field name="email">
            {(field) => {
              const isEmailAlreadyUsed =
                EmailZod.safeParse(field.state.value).data === emailAlreadyUsed
              return (
                <FormInputField
                  field={field}
                  label={t("User.email.label")}
                  isMandatory
                  type="email"
                  autoComplete="off"
                  externalError={
                    isEmailAlreadyUsed ? t("User.create.errorEmailAlreadyUsed") : undefined
                  }
                />
              )
            }}
          </form.Field>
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
                    associationsAssigned={[]}
                    associationSearch={associationSearch}
                    isReadOnly={false}
                    isOwnAccount={false}
                  />
                )
              }}
            </form.Field>
          )
        }}
      </form.Field>

      <FormActionsContainer>
        <Button variant="subtle" asChild>
          <Link to="/user/users">
            <X size={18} />
            {t("actions.cancel")}
          </Link>
        </Button>

        <Button type="submit" isLoading={isSubmitting}>
          {isSubmitting ? <></> : <Plus size={18} />}
          {t("actions.create")}
        </Button>
      </FormActionsContainer>
    </form>
  )
}
