import { classNames } from "../../configuration.ts"
import { MainLayout } from "../../Layout/MainLayout/MainLayout.tsx"

export interface SearchMainLayoutProps extends React.PropsWithChildren {
  className?: string
  asSection?: boolean
}
export const SearchMainLayout: React.FC<SearchMainLayoutProps> = (props) => {
  const { children, className, asSection = false } = props

  if (asSection) {
    return (
      <section
        data-slot="search-section"
        className={classNames("flex min-h-0 flex-1 shrink flex-col gap-3", className)}
      >
        {children}
      </section>
    )
  }

  return (
    <MainLayout
      className={classNames(
        "flex min-h-0 flex-1 shrink flex-col gap-3 px-3 py-3 sm:px-4",
        className,
      )}
    >
      {children}
    </MainLayout>
  )
}

export interface SearchActionsContainerProps extends React.PropsWithChildren {
  className?: string
}
export const SearchActionsContainer: React.FC<SearchActionsContainerProps> = (props) => {
  const { children, className } = props

  return (
    <section
      className={classNames(
        "sticky bottom-0 z-20 flex shrink-0 flex-nowrap items-center justify-between gap-x-2 gap-y-3 bg-background",
        "in-data-[slot=search-section]:-mt-3 in-data-[slot=search-section]:py-3",
        className,
      )}
    >
      {children}
    </section>
  )
}

export interface SearchActionGroupProps extends React.PropsWithChildren {
  className?: string
}
export const SearchActionGroup: React.FC<SearchActionGroupProps> = (props) => {
  const { children, className } = props

  return (
    <div
      className={classNames(
        "flex min-w-0 shrink-0 flex-nowrap items-center gap-1.5 sm:gap-3",
        "justify-start last:justify-end lg:w-1/3 lg:shrink",
        className,
      )}
    >
      {children}
    </div>
  )
}
