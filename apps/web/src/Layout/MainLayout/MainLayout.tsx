import { classNames } from "../../configuration.ts"

export interface MainLayoutProps extends React.ComponentProps<"main"> {
  center?: boolean
}
export const MainLayout: React.FC<MainLayoutProps> = (props) => {
  const { className, center = false, ...rest } = props

  return (
    <main
      className={classNames(
        "flex-1 overflow-auto",
        {
          "flex h-dvh flex-col items-center justify-center text-center": center,
        },
        className,
      )}
      {...rest}
    />
  )
}
