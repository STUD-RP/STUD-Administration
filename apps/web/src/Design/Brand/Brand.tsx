import { NAME } from "@repo/utils/configuration"
import { classNames } from "../../configuration.ts"

export interface BrandTitleProps {
  className?: string
}
export const BrandTitle: React.FC<BrandTitleProps> = (props) => {
  const { className } = props

  return (
    <span className={classNames("font-extrabold tracking-tight text-primary", className)}>
      {NAME}
    </span>
  )
}
