import type { OmitStrict } from "@repo/utils/type"
import { classNames } from "../../configuration.ts"
import type { FormFieldApi } from "../../Hook/useFormZodI18n.ts"
import { getIsFieldErrorVisible } from "../../Hook/useFormZodI18n.ts"
import { FormField, FormFieldDescription, FormFieldError, FormFieldLabel } from "./FormField.tsx"
import type { FormInputProps } from "./FormInput.tsx"
import { FormInput } from "./FormInput.tsx"
import { FormInputGroup, FormInputGroupAddon, FormInputGroupInput } from "./FormInputGroup.tsx"

export interface FormInputFieldProps extends OmitStrict<
  FormInputProps,
  "id" | "name" | "value" | "onChange" | "onBlur" | "aria-invalid"
> {
  field: FormFieldApi<string>
  label: string
  isMandatory?: boolean
  externalError?: string
  description?: string

  /** Shown at the end of the input: the unit of the value, or a control that fills it. */
  addon?: React.ReactNode
}
export const FormInputField: React.FC<FormInputFieldProps> = (props) => {
  const { field, label, isMandatory, externalError, description, addon, ...rest } = props

  const hasExternalError = externalError != null
  const isInvalid = hasExternalError || getIsFieldErrorVisible(field)

  const inputProps: FormInputProps = {
    id: field.name,
    name: field.name,
    value: field.state.value,
    onChange: (event) => {
      field.handleChange(event.target.value)
    },
    onBlur: field.handleBlur,
    "aria-invalid": isInvalid,
    ...rest,
  }

  return (
    <FormField data-invalid={isInvalid}>
      <FormFieldLabel htmlFor={field.name} isMandatory={isMandatory}>
        {label}
      </FormFieldLabel>
      {addon == null ? (
        <FormInput {...inputProps} />
      ) : (
        <FormInputGroup>
          <FormInputGroupInput
            {...inputProps}
            className={classNames("pl-3", inputProps.className)}
          />
          <FormInputGroupAddon>{addon}</FormInputGroupAddon>
        </FormInputGroup>
      )}
      {description == null ? <></> : <FormFieldDescription>{description}</FormFieldDescription>}
      {isInvalid ? (
        <FormFieldError errors={hasExternalError ? [externalError] : field.state.meta.errors} />
      ) : (
        <></>
      )}
    </FormField>
  )
}
