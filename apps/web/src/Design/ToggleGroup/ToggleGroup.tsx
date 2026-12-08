import { classNames } from "../../configuration.ts"
import { Button } from "../Button/Button.tsx"
import { TooltipHelper } from "../Tooltip/Tooltip.tsx"

export interface ToggleGroupOption<Value extends string> {
  value: Value
  label: string
  icon: React.ReactNode
}

export interface ToggleGroupProps<Value extends string> {
  label: string
  options: ReadonlyArray<ToggleGroupOption<Value>>
  value: Value
  onValueChange: (value: Value) => void
  className?: string
}
export const ToggleGroup = <Value extends string>(
  props: ToggleGroupProps<Value>,
): React.ReactNode => {
  const { label, options, value, onValueChange, className } = props

  return (
    <div
      role="group"
      aria-label={label}
      className={classNames(
        "flex shrink-0 items-center gap-0.5 rounded-md border border-border-default p-0.5",
        className,
      )}
    >
      {options.map((option) => {
        const isSelected = value === option.value
        return (
          <TooltipHelper key={option.value} label={option.label}>
            <Button
              variant="ghost"
              type="button"
              className={classNames("px-2 py-1", {
                "bg-background-tint text-primary": isSelected,
                "text-content-secondary": !isSelected,
              })}
              aria-pressed={isSelected}
              aria-label={option.label}
              onClick={() => {
                onValueChange(option.value)
              }}
            >
              {option.icon}
            </Button>
          </TooltipHelper>
        )
      })}
    </div>
  )
}
