import { Badge } from "../../../Design/Badge/Badge.tsx"
import type { LogDataDisplayProps } from "../registry/_types.ts"

export const LogDataBadgesDisplay: React.FC<LogDataDisplayProps<string[]>> = (props) => {
  const { value } = props

  return (
    <span className="-my-0.5 inline-block align-top">
      {value.map((label) => {
        return (
          <Badge key={label} className="my-0.5 mr-1 last:mr-0">
            {label}
          </Badge>
        )
      })}
    </span>
  )
}
