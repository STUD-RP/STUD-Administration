import { CircleCheck, CircleX } from "lucide-react"
import { useTranslations } from "use-intl"
import { classNames } from "../../../configuration.ts"
import type { LogDataDisplayProps } from "../registry/_types.ts"

export const LogDataBooleanDisplay: React.FC<LogDataDisplayProps<boolean>> = (props) => {
  const { value } = props
  const t = useTranslations()

  const Icon = value ? CircleCheck : CircleX

  return (
    <span
      className={classNames("flex items-center gap-1 font-medium", {
        "text-state-success-strong": value,
        "text-state-error-strong": !value,
      })}
    >
      <Icon size={16} className="shrink-0" />
      {value ? t("data.yes") : t("data.no")}
    </span>
  )
}
