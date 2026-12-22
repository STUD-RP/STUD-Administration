import type { AssociationSummary } from "@repo/models/Association"
import type { UserCreate, UserCreateConflictErrorData } from "@repo/models/AuthUser"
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

const USER_FIELD_LABEL_KEYS = {
  email: "User.email.label",
  firstName: "User.firstName.label",
  lastName: "User.lastName.label",
  associationIds: "User.associations.label",
} as const satisfies Record<keyof UserCreate, string>

const USER_CREATE_DEFAULT_VALUES: UserCreate = {
  email: "",
  firstName: "",
  lastName: "",
  associationIds: [],
}

export interface UserCreateConflict extends UserCreateConflictErrorData {
  email: UserCreate["email"]
}

export interface UserCreateFormUIProps {
  associationSearch: UseInfiniteSearchOutput<AssociationSummary>
  conflict: UserCreateConflict | null
  onCreate: (userCreate: UserCreate) => Promise<void>
}

export const UserCreateFormUI: React.FC<UserCreateFormUIProps> = (props) => {
  const { associationSearch, conflict, onCreate } = props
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
    if (conflict != null) {
      focusFirstInvalidField(["email"])
    }
  }, [conflict])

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
          <form.Field name="firstName">
            {(field) => {
              return (
                <FormInputField
                  field={field}
                  label={t("User.firstName.label")}
                  isMandatory
                  type="text"
                  autoComplete="off"
                />
              )
            }}
          </form.Field>

          <form.Field name="lastName">
            {(field) => {
              return (
                <FormInputField
                  field={field}
                  label={t("User.lastName.label")}
                  isMandatory
                  type="text"
                  autoComplete="off"
                />
              )
            }}
          </form.Field>

          <form.Field name="email">
            {(field) => {
              const isEmailInConflict =
                conflict != null && EmailZod.safeParse(field.state.value).data === conflict.email
              return (
                <FormInputField
                  field={field}
                  label={t("User.email.label")}
                  description={t("User.create.emailDescription")}
                  isMandatory
                  type="email"
                  autoComplete="off"
                  externalError={
                    isEmailInConflict ? t(`User.create.conflicts.${conflict.reason}`) : undefined
                  }
                />
              )
            }}
          </form.Field>
        </FormSectionRow>
      </FormSectionCard>

      <form.Field name="associationIds">
        {(associationIdsField) => {
          return (
            <UserAccessFormSection
              role="associationAdministrator"
              associationIdsField={associationIdsField}
              associationsAssigned={[]}
              associationSearch={associationSearch}
              isAssociationMandatory
              isReadOnly={false}
            />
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
