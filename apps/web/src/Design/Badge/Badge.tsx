import { createContext, useContext } from "react"
import { classNames } from "../../configuration.ts"

const BADGE_VARIANTS = ["neutral", "primary", "info", "success", "warning", "danger"] as const
export type BadgeVariant = (typeof BADGE_VARIANTS)[number]

export const BadgeHeadingContext = createContext(false)

export interface BadgeProps extends Omit<React.ComponentProps<"span">, "color"> {
  variant?: BadgeVariant
  leftIcon?: React.ReactNode
}

export const Badge: React.FC<BadgeProps> = (props) => {
  const { variant = "neutral", leftIcon, className, children, ...rest } = props

  const isHeading = useContext(BadgeHeadingContext)

  return (
    <span
      className={classNames(
        "inline-flex max-w-full items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset",
        {
          "bg-background-gray text-content-body ring-border-default": variant === "neutral",
          "bg-background-tint text-primary ring-border-primary/30": variant === "primary",
          "bg-state-info/10 text-state-info-strong ring-state-info/25": variant === "info",
          "bg-state-success/10 text-state-success-strong ring-state-success/25":
            variant === "success",
          "bg-state-warning/15 text-state-warning-strong ring-state-warning/40":
            variant === "warning",
          "bg-state-error/10 text-state-error-strong ring-state-error/25": variant === "danger",
        },
        className,
        { "gap-1.5 rounded-none bg-transparent p-0 text-base ring-0": isHeading },
      )}
      {...rest}
    >
      {leftIcon == null ? (
        <></>
      ) : (
        <span className={classNames("flex shrink-0 items-center", { "[&_svg]:size-4": isHeading })}>
          {leftIcon}
        </span>
      )}
      <span
        className={classNames("min-w-0 wrap-break-word", { "text-content-primary": isHeading })}
      >
        {children}
      </span>
    </span>
  )
}
