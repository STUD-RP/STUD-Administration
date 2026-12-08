import type { OmitStrict } from "@repo/utils/type"
import { CheckIcon } from "lucide-react"
import { Checkbox as CheckboxPrimitive } from "radix-ui"
import { classNames } from "../../configuration.ts"
import { Spinner } from "../Spinner/Spinner.tsx"

export interface FormCheckboxProps extends OmitStrict<
  React.ComponentProps<typeof CheckboxPrimitive.Root>,
  "checked" | "onCheckedChange"
> {
  checked?: boolean
  onCheckedChange?: (checked: boolean) => void
  isLoading?: boolean

  /**
   * A checkbox is a button, and a button inside a button breaks hydration. Set it when the checkbox sits inside another button.
   */
  asDiv?: boolean
}
export const FormCheckbox: React.FC<FormCheckboxProps> = (props) => {
  const {
    className,
    checked = false,
    onCheckedChange,
    isLoading = false,
    asDiv = false,
    ...rest
  } = props

  if (isLoading) {
    return <Spinner size={20} />
  }

  const indicator = (
    <CheckboxPrimitive.Indicator
      data-slot="checkbox-indicator"
      className="grid place-content-center transition-none"
    >
      <CheckIcon className="size-3.5 stroke-[3px] text-white" />
    </CheckboxPrimitive.Indicator>
  )

  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      checked={checked}
      onCheckedChange={onCheckedChange}
      className={classNames(
        "peer relative flex size-5 shrink-0 items-center justify-center rounded-sm border border-border-primary bg-white shadow-sm transition-all outline-none hover:border-primary focus-visible:border-border-primary focus-visible:ring-[3px] focus-visible:ring-border-primary/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-state-error aria-invalid:ring-[3px] aria-invalid:ring-state-error/20",
        {
          "border-primary bg-primary": checked,
        },
        className,
      )}
      asChild={asDiv}
      {...rest}
    >
      {asDiv ? <div>{indicator}</div> : indicator}
    </CheckboxPrimitive.Root>
  )
}
