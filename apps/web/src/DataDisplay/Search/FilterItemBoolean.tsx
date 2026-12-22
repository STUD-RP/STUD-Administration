import { CircleCheck, CircleX, Layers } from "lucide-react"
import { useTranslations } from "use-intl"
import { RadioGroup as RadioGroupPrimitive } from "radix-ui"
import { classNames } from "../../configuration.ts"
import type { SearchFilter } from "./SearchFilters.tsx"

const BOOLEAN_CHOICES = ["all", "positive", "negative"] as const
type BooleanChoice = (typeof BOOLEAN_CHOICES)[number]

export interface FilterItemBooleanProps {
  filter: SearchFilter
}
export const FilterItemBoolean: React.FC<FilterItemBooleanProps> = (props) => {
  const { filter } = props
  const [positive, negative] = filter.data

  const t = useTranslations()

  if (positive == null || negative == null) {
    return <></>
  }

  const getSelectedChoice = (): BooleanChoice => {
    const [selectedValue] = filter.selectedValues
    if (filter.selectedValues.length !== 1) {
      return "all"
    }
    if (selectedValue === positive.value) {
      return "positive"
    }
    if (selectedValue === negative.value) {
      return "negative"
    }
    return "all"
  }

  const handleValueChange = (choice: string): void => {
    if (choice === "positive") {
      filter.onSelect([positive.value])
      return
    }
    if (choice === "negative") {
      filter.onSelect([negative.value])
      return
    }
    const isNoFilterDefault = (filter.defaultValues ?? []).length === 0
    filter.onSelect(isNoFilterDefault ? [] : [positive.value, negative.value])
  }

  const choiceLabels: Record<BooleanChoice, React.ReactNode> = {
    all: t("data.filters.all"),
    positive: positive.display ?? positive.label,
    negative: negative.display ?? negative.label,
  }

  return (
    <RadioGroupPrimitive.Root
      value={getSelectedChoice()}
      onValueChange={handleValueChange}
      orientation="vertical"
      aria-label={filter.label}
      className="mt-2 flex flex-col gap-1"
    >
      {BOOLEAN_CHOICES.map((choice) => {
        return (
          <RadioGroupPrimitive.Item
            key={choice}
            value={choice}
            className={classNames(
              "flex cursor-pointer items-center gap-2 rounded-md border border-gray bg-white px-3 py-1.5 text-left text-sm font-medium text-content-secondary outline-hidden transition-colors focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1",
              {
                "data-checked:border-primary/40 data-checked:bg-primary/10 data-checked:text-primary data-unchecked:hover:bg-primary/5":
                  choice === "all",
                "data-checked:border-state-success/40 data-checked:bg-state-success/10 data-checked:text-state-success-strong data-unchecked:hover:bg-state-success/5":
                  choice === "positive",
                "data-checked:border-state-error/40 data-checked:bg-state-error/10 data-checked:text-state-error-strong data-unchecked:hover:bg-state-error/5":
                  choice === "negative",
              },
            )}
          >
            {choice === "all" ? <Layers className="size-4 shrink-0 text-primary" /> : <></>}
            {choice === "positive" ? (
              <CircleCheck className="size-4 shrink-0 text-state-success" />
            ) : (
              <></>
            )}
            {choice === "negative" ? (
              <CircleX className="size-4 shrink-0 text-state-error" />
            ) : (
              <></>
            )}
            <span className="min-w-0">{choiceLabels[choice]}</span>
          </RadioGroupPrimitive.Item>
        )
      })}
    </RadioGroupPrimitive.Root>
  )
}
