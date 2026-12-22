import type { OmitStrict } from "@repo/utils/type"
import type { FormFieldApi } from "../../Hook/useFormZodI18n.ts"
import { getIsFieldErrorVisible } from "../../Hook/useFormZodI18n.ts"
import { FormField, FormFieldError, FormFieldLabel } from "./FormField.tsx"
import type { FormInputProps } from "./FormInput.tsx"
import { FormInput } from "./FormInput.tsx"

export interface FormInputFieldProps extends OmitStrict<
  FormInputProps,
  "id" | "name" | "value" | "onChange" | "onBlur" | "aria-invalid"
> {
  field: FormFieldApi<string>
  label: string
  isMandatory?: boolean
  externalError?: string
}
export const FormInputField: React.FC<FormInputFieldProps> = (props) => {
  const { field, label, isMandatory, externalError, ...rest } = props

  const hasExternalError = externalError != null
  const isInvalid = hasExternalError || getIsFieldErrorVisible(field)

  return (
    <FormField data-invalid={isInvalid}>
      <FormFieldLabel htmlFor={field.name} isMandatory={isMandatory}>
        {label}
      </FormFieldLabel>
      <FormInput
        id={field.name}
        name={field.name}
        value={field.state.value}
        onChange={(event) => {
          field.handleChange(event.target.value)
        }}
        onBlur={field.handleBlur}
        aria-invalid={isInvalid}
        {...rest}
      />
      {isInvalid ? (
        <FormFieldError errors={hasExternalError ? [externalError] : field.state.meta.errors} />
      ) : (
        <></>
      )}
    </FormField>
  )
}
