import { classNames } from "../../configuration.ts"

export interface SectionProps extends React.ComponentProps<"section"> {}
export const Section: React.FC<SectionProps> = (props) => {
  const { className, ...rest } = props

  return <section className={classNames("mx-3 sm:mx-4 print:m-0", className)} {...rest} />
}
