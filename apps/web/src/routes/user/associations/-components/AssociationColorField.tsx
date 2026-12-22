import { AssociationZod } from "@repo/models/Association"
import { useTranslations } from "use-intl"
import type { FormInputFieldProps } from "../../../../Design/Form/FormInputField.tsx"
import { FormInputField } from "../../../../Design/Form/FormInputField.tsx"
import { handleFieldChangeAndLeave } from "../../../../Hook/useFormZodI18n.ts"

const COLOR_PICKER_DEFAULT = "#ffffff"

export interface AssociationColorFieldProps extends Pick<FormInputFieldProps, "field"> {}

export const AssociationColorField: React.FC<AssociationColorFieldProps> = (props) => {
  const { field } = props
  const t = useTranslations()

  const color = AssociationZod.primaryColor.safeParse(field.state.value).data

  return (
    <FormInputField
      field={field}
      label={t("Association.primaryColor.label")}
      placeholder="#0B5FFF"
      addon={
        <input
          type="color"
          aria-label={t("Association.primaryColor.pick")}
          value={color ?? COLOR_PICKER_DEFAULT}
          onChange={(event) => {
            handleFieldChangeAndLeave(field, event.target.value)
          }}
          className="h-7 w-10 cursor-pointer"
        />
      }
    />
  )
}
