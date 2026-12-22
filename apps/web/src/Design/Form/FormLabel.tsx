import { Label as LabelPrimitive } from "radix-ui"
import { useTranslations } from "use-intl"
import { classNames } from "../../configuration.ts"
import { TooltipHelper } from "../Tooltip/Tooltip.tsx"

export interface FormLabelProps extends React.ComponentProps<typeof LabelPrimitive.Root> {
  isMandatory?: boolean
}
export const FormLabel: React.FC<FormLabelProps> = (props) => {
  const { children, className, isMandatory = false, ...rest } = props
  const t = useTranslations()

  return (
    <LabelPrimitive.Root
      data-slot="label"
      className={classNames(
        "flex items-center gap-1 text-sm leading-none font-medium select-none",
        className,
      )}
      {...rest}
    >
      {isMandatory ? (
        <TooltipHelper label={t("data.mandatoryField")}>
          <span className="text-state-error">* </span>
        </TooltipHelper>
      ) : (
        <></>
      )}
      {children}
    </LabelPrimitive.Root>
  )
}
