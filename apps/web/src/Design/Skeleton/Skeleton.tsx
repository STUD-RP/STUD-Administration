import { classNames } from "../../configuration.ts"

export interface SkeletonProps extends React.ComponentProps<"div"> {}
export const Skeleton: React.FC<SkeletonProps> = (props) => {
  const { className, ...rest } = props

  return <div className={classNames("animate-pulse rounded-md bg-gray", className)} {...rest} />
}
