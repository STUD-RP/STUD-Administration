import type { AssociationSummary } from "@repo/models/Association"
import type { UserUpdate } from "@repo/models/AuthUser"
import { USER_ROLES } from "@repo/models/AuthUser"
import { deduplicateBy } from "@repo/utils/array"
import { ShieldCheck } from "lucide-react"
import { useState } from "react"
import { useTranslations } from "use-intl"
import { Combobox } from "../../../../Design/Combobox/Combobox.tsx"
import {
  FormField,
  FormFieldDescription,
  FormFieldError,
  FormFieldLabel,
} from "../../../../Design/Form/FormField.tsx"
import { FormSectionCard, FormSectionRow } from "../../../../Design/Form/FormSectionCard.tsx"
import type { FormFieldApi } from "../../../../Hook/useFormZodI18n.ts"
import {
  getIsFieldErrorVisible,
  handleFieldChangeAndLeave,
} from "../../../../Hook/useFormZodI18n.ts"
import type { UseInfiniteSearchOutput } from "../../../../Hook/useInfiniteSearch.ts"
import { UserRoleBadge } from "../../../../DataDisplay/AuthUser/UserRoleBadge/UserRoleBadge.tsx"

export interface UserAccessFormSectionProps {
  roleField: FormFieldApi<UserUpdate["role"]>
  associationIdsField: FormFieldApi<UserUpdate["associationIds"]>
  associationsAssigned: AssociationSummary[]
  associationSearch: UseInfiniteSearchOutput<AssociationSummary>
  isReadOnly: boolean
  isOwnAccount: boolean
}

export const UserAccessFormSection: React.FC<UserAccessFormSectionProps> = (props) => {
  const {
    roleField,
    associationIdsField,
    associationsAssigned,
    associationSearch,
    isReadOnly,
    isOwnAccount,
  } = props
  const t = useTranslations()

  const [associationsPicked, setAssociationsPicked] = useState<AssociationSummary[]>([])

  const isSuperAdministrator = roleField.state.value === "superAdministrator"
  const isAssociationIdsInvalid = getIsFieldErrorVisible(associationIdsField)

  const roleItems = USER_ROLES.map((role) => {
    return {
      value: role,
      label: t(`User.role.values.${role}`),
      display: <UserRoleBadge role={role} />,
    }
  })
  const associationsSelected = [...associationsAssigned, ...associationsPicked].filter(
    (association) => {
      return associationIdsField.state.value.includes(association.id)
    },
  )
  const associationOptions = deduplicateBy(
    [...associationSearch.items, ...associationsSelected],
    (association) => {
      return association.id
    },
  )

  return (
    <FormSectionCard title={t("User.sections.access")} icon={<ShieldCheck size={18} />}>
      <FormSectionRow className="lg:grid-cols-2">
        <FormField>
          <FormFieldLabel htmlFor={roleField.name} isMandatory>
            {t("User.role.label")}
          </FormFieldLabel>
          <Combobox
            id={roleField.name}
            data={roleItems}
            selectedValue={roleField.state.value}
            onSelect={(role) => {
              if (role == null) {
                return
              }
              handleFieldChangeAndLeave(roleField, role)
              if (role === "superAdministrator") {
                associationIdsField.handleChange([])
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

        <FormField data-invalid={isAssociationIdsInvalid}>
          <FormFieldLabel htmlFor={associationIdsField.name}>
            {t("User.associations.label")}
          </FormFieldLabel>
          <Combobox
            id={associationIdsField.name}
            variant="multiple"
            selectedItemsVariant="chips"
            data={associationOptions.map((association) => {
              return { value: association.id, label: association.name }
            })}
            selectedValues={associationIdsField.state.value}
            onSelect={(associationIds) => {
              handleFieldChangeAndLeave(associationIdsField, associationIds)
              setAssociationsPicked(
                associationOptions.filter((association) => {
                  return associationIds.includes(association.id)
                }),
              )
            }}
            disabled={isReadOnly || isSuperAdministrator}
            aria-invalid={isAssociationIdsInvalid}
            search={associationSearch.search}
          />
          {isSuperAdministrator ? (
            <FormFieldDescription>{t("User.associations.superAdministrator")}</FormFieldDescription>
          ) : (
            <></>
          )}
          {isAssociationIdsInvalid ? (
            <FormFieldError errors={associationIdsField.state.meta.errors} />
          ) : (
            <></>
          )}
        </FormField>
      </FormSectionRow>
    </FormSectionCard>
  )
}
