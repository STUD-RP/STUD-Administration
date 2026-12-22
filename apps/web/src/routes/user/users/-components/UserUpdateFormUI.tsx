import type { AssociationSummary } from "@repo/models/Association"
import type { UserGetOutput, UserInfo, UserUpdate } from "@repo/models/AuthUser"
import { USER_ROLES, UserUpdateZodObject } from "@repo/models/AuthUser"
import { deduplicateBy } from "@repo/utils/array"
import { useSelector } from "@tanstack/react-form"
import { Info, ShieldCheck } from "lucide-react"
import { useState } from "react"
import { useTranslations } from "use-intl"
import { Combobox } from "../../../../Design/Combobox/Combobox.tsx"
import { FormActions } from "../../../../Design/Form/FormActions.tsx"
import {
  FormField,
  FormFieldDescription,
  FormFieldError,
  FormFieldLabel,
} from "../../../../Design/Form/FormField.tsx"
import { FormInput } from "../../../../Design/Form/FormInput.tsx"
import { FormSectionCard, FormSectionRow } from "../../../../Design/Form/FormSectionCard.tsx"
import {
  getIsFieldErrorVisible,
  handleFieldChangeAndLeave,
  useFormZodI18n,
} from "../../../../Hook/useFormZodI18n.ts"
import type { UseInfiniteSearchOutput } from "../../../../Hook/useInfiniteSearch.ts"
import { UserRoleBadge } from "./UserRoleBadge.tsx"

const USER_UPDATE_FIELD_LABEL_KEYS = {
  displayName: "User.displayName.label",
  role: "User.role.label",
  associationIds: "User.associations.label",
} as const satisfies Record<keyof UserUpdate, string>

export interface UserUpdateFormUIProps {
  user: UserGetOutput
  associationSearch: UseInfiniteSearchOutput<AssociationSummary>
  authenticatedUser: Pick<UserInfo, "id" | "role">
  onUpdate: (userUpdate: UserUpdate) => Promise<boolean>
}

export const UserUpdateFormUI: React.FC<UserUpdateFormUIProps> = (props) => {
  const { user, associationSearch, authenticatedUser, onUpdate } = props
  const t = useTranslations()

  const [associationsPicked, setAssociationsPicked] = useState<AssociationSummary[]>([])

  const isReadOnly = authenticatedUser.role !== "superAdministrator"
  const isOwnAccount = authenticatedUser.id === user.id

  const form = useFormZodI18n({
    schema: UserUpdateZodObject,
    getFieldNameLabel: (fieldName) => {
      return t(USER_UPDATE_FIELD_LABEL_KEYS[fieldName as keyof UserUpdate])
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
  const isSuperAdministrator = useSelector(form.store, (state) => {
    return state.values.role === "superAdministrator"
  })

  const roleItems = USER_ROLES.map((role) => {
    return {
      value: role,
      label: t(`User.role.values.${role}`),
      display: <UserRoleBadge role={role} />,
    }
  })
  const getAssociationOptions = (
    associationIds: Array<AssociationSummary["id"]>,
  ): AssociationSummary[] => {
    const associationsSelected = [...user.associations, ...associationsPicked].filter(
      (association) => {
        return associationIds.includes(association.id)
      },
    )
    return deduplicateBy([...associationSearch.items, ...associationsSelected], (association) => {
      return association.id
    })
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
      {isReadOnly ? (
        <p className="text-sm text-content-secondary">{t("User.update.readOnly")}</p>
      ) : (
        <></>
      )}

      <FormSectionCard title={t("User.sections.identity")} icon={<Info size={18} />}>
        <FormSectionRow className="lg:grid-cols-2">
          <form.Field name="displayName">
            {(field) => {
              const isInvalid = getIsFieldErrorVisible(field)
              return (
                <FormField data-invalid={isInvalid}>
                  <FormFieldLabel htmlFor={field.name} isMandatory>
                    {t("User.displayName.label")}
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
                    readOnly={isReadOnly}
                    aria-invalid={isInvalid}
                  />
                  {isInvalid ? <FormFieldError errors={field.state.meta.errors} /> : <></>}
                </FormField>
              )
            }}
          </form.Field>

          <FormField>
            <FormFieldLabel htmlFor="email">{t("User.email.label")}</FormFieldLabel>
            <FormInput id="email" type="email" value={user.email ?? ""} readOnly />
          </FormField>
        </FormSectionRow>
      </FormSectionCard>

      <FormSectionCard title={t("User.sections.access")} icon={<ShieldCheck size={18} />}>
        <FormSectionRow className="lg:grid-cols-2">
          <form.Field name="role">
            {(field) => {
              return (
                <FormField>
                  <FormFieldLabel htmlFor={field.name} isMandatory>
                    {t("User.role.label")}
                  </FormFieldLabel>
                  <Combobox
                    id={field.name}
                    data={roleItems}
                    selectedValue={field.state.value}
                    onSelect={(role) => {
                      if (role == null) {
                        return
                      }
                      handleFieldChangeAndLeave(field, role)
                      if (role === "superAdministrator") {
                        form.setFieldValue("associationIds", [])
                      }
                    }}
                    disabled={isReadOnly || isOwnAccount}
                  />
                  {isOwnAccount && !isReadOnly ? (
                    <FormFieldDescription>{t("User.updateRole.ownAccount")}</FormFieldDescription>
                  ) : (
                    <></>
                  )}
                </FormField>
              )
            }}
          </form.Field>

          <form.Field name="associationIds">
            {(field) => {
              const associationOptions = getAssociationOptions(field.state.value)
              const isInvalid = getIsFieldErrorVisible(field)
              return (
                <FormField data-invalid={isInvalid}>
                  <FormFieldLabel htmlFor={field.name}>
                    {t("User.associations.label")}
                  </FormFieldLabel>
                  <Combobox
                    id={field.name}
                    variant="multiple"
                    selectedItemsVariant="chips"
                    data={associationOptions.map((association) => {
                      return { value: association.id, label: association.name }
                    })}
                    selectedValues={field.state.value}
                    onSelect={(associationIds) => {
                      handleFieldChangeAndLeave(field, associationIds)
                      setAssociationsPicked(
                        associationOptions.filter((association) => {
                          return associationIds.includes(association.id)
                        }),
                      )
                    }}
                    disabled={isReadOnly || isSuperAdministrator}
                    aria-invalid={isInvalid}
                    search={associationSearch.search}
                  />
                  {isSuperAdministrator ? (
                    <FormFieldDescription>
                      {t("User.associations.superAdministrator")}
                    </FormFieldDescription>
                  ) : (
                    <></>
                  )}
                  {isInvalid ? <FormFieldError errors={field.state.meta.errors} /> : <></>}
                </FormField>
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
