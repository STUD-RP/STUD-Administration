import type { LogDataDisplayProps } from "../registry/_types.ts"

export const LogDataStringDisplay: React.FC<LogDataDisplayProps<string>> = (props) => {
  const { value } = props

  return <>{value}</>
}
