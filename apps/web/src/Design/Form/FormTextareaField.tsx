import type { OmitStrict } from "@repo/utils/type"
import { classNames } from "../../configuration.ts"
import type { FormFieldApi } from "../../Hook/useFormZodI18n.ts"
import { getIsFieldErrorVisible } from "../../Hook/useFormZodI18n.ts"
import { FormField, FormFieldDescription, FormFieldError, FormFieldLabel } from "./FormField.tsx"

export interface FormTextareaFieldProps extends OmitStrict<
  React.ComponentProps<"textarea">,
  "id" | "name" | "value" | "onChange" | "onBlur" | "aria-invalid"
> {
  field: FormFieldApi<string>
  label: string
  isMandatory?: boolean
  description?: string
}
/** Grows with its content. */
export const FormTextareaField: React.FC<FormTextareaFieldProps> = (props) => {
  const { field, label, isMandatory, description, className, ...rest } = props

  const isInvalid = getIsFieldErrorVisible(field)

  return (
    <FormField data-invalid={isInvalid}>
      <FormFieldLabel htmlFor={field.name} isMandatory={isMandatory}>
        {label}
      </FormFieldLabel>
      <textarea
        id={field.name}
        name={field.name}
        value={field.state.value}
        onChange={(event) => {
          field.handleChange(event.target.value)
        }}
        onBlur={field.handleBlur}
        aria-invalid={isInvalid}
        data-slot="textarea"
        className={classNames(
          "field-sizing-content min-h-32 w-full min-w-0 rounded-md border border-gray bg-white px-3 py-2 text-base text-content-primary outline-none placeholder:text-content-secondary focus-visible:border-border-primary focus-visible:ring-[3px] focus-visible:ring-border-primary/30 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-state-error sm:text-sm",
          className,
        )}
        {...rest}
      />
      {description == null ? <></> : <FormFieldDescription>{description}</FormFieldDescription>}
      {isInvalid ? <FormFieldError errors={field.state.meta.errors} /> : <></>}
    </FormField>
  )
}
