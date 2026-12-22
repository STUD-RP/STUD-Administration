import { useTranslations } from "use-intl"
import { classNames } from "../../configuration.ts"

export interface SpinnerIconProps {
  size?: number
  className?: string
}

/**
 * A spinner inside a control that already says it is busy (`aria-busy` on a button, the text of a toast). Announcing it there would add "Loading" to the accessible name of the control.
 */
export const SpinnerIcon: React.FC<SpinnerIconProps> = (props) => {
  const { size = 50, className } = props

  return (
    <span
      aria-hidden="true"
      style={{
        width: size,
        height: size,
      }}
      className={classNames(
        "flex animate-spin rounded-full border-2 border-current border-t-transparent text-primary",
        className,
      )}
    />
  )
}

export interface SpinnerProps {
  size?: number
}
export const Spinner: React.FC<SpinnerProps> = (props) => {
  const { size } = props
  const t = useTranslations()

  return (
    <div role="status" aria-label={t("loading")} className="flex w-fit">
      <SpinnerIcon size={size} />
      <span className="sr-only">{t("loading")}</span>
    </div>
  )
}
