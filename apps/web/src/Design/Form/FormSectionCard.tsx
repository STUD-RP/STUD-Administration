import { classNames } from "../../configuration.ts"

export interface FormSectionCardProps extends React.ComponentProps<"section"> {
  title: string
  icon: React.ReactNode
}
export const FormSectionCard: React.FC<FormSectionCardProps> = (props) => {
  const { title, icon, className, children, ...rest } = props

  return (
    <section
      data-slot="form-section-card"
      className={classNames(
        "overflow-hidden rounded-2xl border border-border-default bg-white shadow-sm transition-shadow duration-300 hover:shadow-md",
        className,
      )}
      {...rest}
    >
      <header className="flex items-center gap-3 border-b border-border-subtle bg-background-tint px-4 py-3 sm:px-5">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          {icon}
        </span>
        <h2 className="text-base font-semibold text-primary">{title}</h2>
      </header>

      <div className="flex flex-col gap-5 px-4 py-5 sm:px-5">{children}</div>
    </section>
  )
}

export interface FormSectionRowProps extends React.ComponentProps<"div"> {}
export const FormSectionRow: React.FC<FormSectionRowProps> = (props) => {
  const { className, ...rest } = props

  return (
    <div
      className={classNames(
        "grid grid-cols-1 gap-x-4 gap-y-5 sm:grid-cols-2 lg:grid-cols-3",
        className,
      )}
      {...rest}
    />
  )
}
