import type { AssociationSummary } from "@repo/models/Association"
import type { UserInfo, UserUpdate } from "@repo/models/AuthUser"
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
import { FormInput } from "../../../../Design/Form/FormInput.tsx"
import { FormSectionCard, FormSectionRow } from "../../../../Design/Form/FormSectionCard.tsx"
import type { FormFieldApi } from "../../../../Hook/useFormZodI18n.ts"
import {
  getIsFieldErrorVisible,
  handleFieldChangeAndLeave,
} from "../../../../Hook/useFormZodI18n.ts"
import type { UseInfiniteSearchOutput } from "../../../../Hook/useInfiniteSearch.ts"

export interface UserAccessFormSectionProps {
  role: UserInfo["role"]
  associationIdsField: FormFieldApi<UserUpdate["associationIds"]>
  associationsAssigned: AssociationSummary[]
  associationSearch: UseInfiniteSearchOutput<AssociationSummary>
  isAssociationMandatory: boolean
  isReadOnly: boolean
}

export const UserAccessFormSection: React.FC<UserAccessFormSectionProps> = (props) => {
  const {
    role,
    associationIdsField,
    associationsAssigned,
    associationSearch,
    isAssociationMandatory,
    isReadOnly,
  } = props
  const t = useTranslations()

  const [associationsPicked, setAssociationsPicked] = useState<AssociationSummary[]>([])

  const isAssociationIdsInvalid = getIsFieldErrorVisible(associationIdsField)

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
          <FormFieldLabel htmlFor="role">{t("User.role.label")}</FormFieldLabel>
          <FormInput id="role" value={t(`User.role.values.${role}`)} readOnly />
        </FormField>

        <FormField data-invalid={isAssociationIdsInvalid}>
          <FormFieldLabel htmlFor={associationIdsField.name} isMandatory={isAssociationMandatory}>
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
            disabled={isReadOnly}
            aria-invalid={isAssociationIdsInvalid}
            search={associationSearch.search}
          />
          {role === "superAdministrator" ? (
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
