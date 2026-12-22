import { useFormatter } from "use-intl"

/** Enough to never round a rate a user typed. */
const PERCENT_FRACTION_DIGITS_MAX = 20

export interface PercentDisplayProps {
  ratio: number
}
export const PercentDisplay: React.FC<PercentDisplayProps> = (props) => {
  const { ratio } = props
  const format = useFormatter()

  return (
    <span>
      {format.number(ratio, {
        style: "percent",
        maximumFractionDigits: PERCENT_FRACTION_DIGITS_MAX,
      })}
    </span>
  )
}
