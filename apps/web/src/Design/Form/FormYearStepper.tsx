import { ChevronLeft, ChevronRight } from "lucide-react"
import { useTranslations } from "use-intl"
import { Button } from "../Button/Button.tsx"

export interface FormYearStepperProps {
  year: number

  /** Included. */
  yearMaximum: number

  onYearChange: (year: number) => void
}
export const FormYearStepper: React.FC<FormYearStepperProps> = (props) => {
  const { year, yearMaximum, onYearChange } = props
  const t = useTranslations()

  return (
    <div className="flex shrink-0 items-center rounded-lg border border-gray bg-white">
      <Button
        variant="ghost"
        type="button"
        aria-label={t("date.previousYear")}
        onClick={() => {
          onYearChange(year - 1)
        }}
      >
        <ChevronLeft size={18} />
      </Button>
      <span aria-live="polite" className="text-sm font-medium text-content-primary tabular-nums">
        {year}
      </span>
      <Button
        variant="ghost"
        type="button"
        aria-label={t("date.nextYear")}
        disabled={year >= yearMaximum}
        onClick={() => {
          onYearChange(year + 1)
        }}
      >
        <ChevronRight size={18} />
      </Button>
    </div>
  )
}
