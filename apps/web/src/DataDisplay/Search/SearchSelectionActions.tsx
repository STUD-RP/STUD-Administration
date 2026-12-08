import type { OmitStrict } from "@repo/utils/type"
import { LayoutList } from "lucide-react"
import { useTranslations } from "use-intl"
import { classNames } from "../../configuration.ts"
import type { ButtonProps } from "../../Design/Button/Button.tsx"
import { Button } from "../../Design/Button/Button.tsx"
import type {
  DropdownMenuContentProps,
  DropdownMenuItemProps,
  DropdownMenuProps,
} from "../../Design/DropdownMenu/DropdownMenu.tsx"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../../Design/DropdownMenu/DropdownMenu.tsx"
import type { SearchRowId } from "./Search.ts"
import { useSearch } from "./SearchContext.tsx"

export const useSearchSelectedRowIds = (): SearchRowId[] => {
  const { rowSelection } = useSearch()

  return Object.entries(rowSelection)
    .filter(([, isSelected]) => {
      return isSelected
    })
    .map(([rowId]) => {
      return rowId
    })
}

export type SearchSelectionProps = DropdownMenuProps
export const SearchSelection: React.FC<SearchSelectionProps> = (props) => {
  return <DropdownMenu {...props} />
}

export type SearchSelectionTriggerProps = ButtonProps
export const SearchSelectionTrigger: React.FC<SearchSelectionTriggerProps> = (props) => {
  const { disabled = false, className, children, ...rest } = props
  const t = useTranslations()
  const selectedRowIds = useSearchSelectedRowIds()

  return (
    <DropdownMenuTrigger asChild disabled={selectedRowIds.length <= 0 || disabled}>
      <Button
        type="button"
        variant="subtle"
        className={classNames("shrink-0 gap-0 px-1.5 sm:gap-2 sm:px-4", className)}
        {...rest}
      >
        <LayoutList size={14} />
        <span className="sr-only whitespace-nowrap sm:not-sr-only">
          {children ?? t("data.selection.actions")}
        </span>
      </Button>
    </DropdownMenuTrigger>
  )
}

export type SearchSelectionContentProps = DropdownMenuContentProps
export const SearchSelectionContent: React.FC<SearchSelectionContentProps> = (props) => {
  return <DropdownMenuContent {...props} />
}

export interface SearchSelectionActionItemProps extends OmitStrict<
  DropdownMenuItemProps,
  "onSelect"
> {
  icon?: React.ReactNode

  onAction: (selectedRowIds: SearchRowId[]) => void | Promise<void>
}
export const SearchSelectionActionItem: React.FC<SearchSelectionActionItemProps> = (props) => {
  const { icon, onAction, className, children, ...rest } = props
  const selectedRowIds = useSearchSelectedRowIds()

  return (
    <DropdownMenuItem
      className={classNames("gap-2", className)}
      onSelect={() => {
        void onAction(selectedRowIds)
      }}
      {...rest}
    >
      {icon}
      {children}
    </DropdownMenuItem>
  )
}

export interface SearchSelectionActionButtonProps extends OmitStrict<ButtonProps, "onClick"> {
  icon?: React.ReactNode

  onAction: (selectedRowIds: SearchRowId[]) => void | Promise<void>
}
export const SearchSelectionActionButton: React.FC<SearchSelectionActionButtonProps> = (props) => {
  const { icon, onAction, disabled = false, className, children, ...rest } = props
  const selectedRowIds = useSearchSelectedRowIds()

  return (
    <Button
      type="button"
      variant="subtle"
      disabled={selectedRowIds.length <= 0 || disabled}
      className={classNames("shrink-0 gap-0 px-1.5 sm:gap-2 sm:px-4", className)}
      onClick={() => {
        void onAction(selectedRowIds)
      }}
      {...rest}
    >
      {icon}
      <span className="sr-only whitespace-nowrap sm:not-sr-only">{children}</span>
    </Button>
  )
}
