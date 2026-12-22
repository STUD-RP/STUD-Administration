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
        "search-tab:flex search-tab:flex-col *:search-tab:flex *:search-tab:min-h-0 *:search-tab:flex-1 *:search-tab:flex-col",
        {
          "flex h-dvh flex-col items-center justify-center text-center": center,
        },
        className,
      )}
      {...rest}
    />
  )
}
