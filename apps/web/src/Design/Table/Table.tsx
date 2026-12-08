import { classNames } from "../../configuration.ts"

export interface TableProps extends React.ComponentProps<"table"> {}
export const Table: React.FC<TableProps> = (props) => {
  const { className, ...rest } = props

  return (
    <table
      className={classNames("relative w-full caption-bottom border-collapse text-sm", className)}
      {...rest}
    />
  )
}

export interface TableHeaderProps extends React.ComponentProps<"thead"> {}
export const TableHeader: React.FC<TableHeaderProps> = (props) => {
  const { className, ...rest } = props

  return <thead className={classNames("bg-white", className)} {...rest} />
}

export interface TableFooterProps extends React.ComponentProps<"tfoot"> {}
export const TableFooter: React.FC<TableFooterProps> = (props) => {
  const { className, ...rest } = props

  return (
    <tfoot
      className={classNames(
        "sticky bottom-0 z-10 border-t border-border-default bg-white font-medium print:static print:table-row-group",
        className,
      )}
      {...rest}
    />
  )
}

export interface TableBodyProps extends React.ComponentProps<"tbody"> {}
export const TableBody: React.FC<TableBodyProps> = (props) => {
  const { className, ...rest } = props

  return <tbody className={classNames("[&_tr:last-child]:border-0", className)} {...rest} />
}

export interface TableRowProps extends React.ComponentProps<"tr"> {}
export const TableRow: React.FC<TableRowProps> = (props) => {
  const { className, ...rest } = props

  return (
    <tr
      className={classNames(
        "group border-b border-border-subtle transition-colors duration-150 hover:bg-background-tint data-[state=selected]:bg-background-tint",
        "odd:bg-white even:bg-background",
        className,
      )}
      {...rest}
    />
  )
}

export interface TableHeadProps extends React.ComponentProps<"th"> {}
export const TableHead: React.FC<TableHeadProps> = (props) => {
  const { className, ...rest } = props

  return (
    <th
      className={classNames(
        "sticky top-0 z-10 h-11 border-b border-border-default bg-white px-2 text-left align-middle text-sm font-medium tracking-wide text-content-primary",
        "before:absolute before:inset-x-0 before:-top-px before:border-inherit",
        "after:absolute after:inset-x-0 after:-bottom-px after:border-b after:border-inherit",
        "print:static print:before:hidden print:after:hidden",
        className,
      )}
      {...rest}
    />
  )
}

export interface TableCellProps extends React.ComponentProps<"td"> {}
export const TableCell: React.FC<TableCellProps> = (props) => {
  const { className, ...rest } = props

  return (
    <td
      className={classNames("px-2 py-1.5 align-middle text-sm text-content-primary", className)}
      {...rest}
    />
  )
}

export interface TableCaptionProps extends React.ComponentProps<"caption"> {}
export const TableCaption: React.FC<TableCaptionProps> = (props) => {
  const { className, ...rest } = props

  return (
    <caption className={classNames("mt-4 text-sm text-content-secondary", className)} {...rest} />
  )
}
