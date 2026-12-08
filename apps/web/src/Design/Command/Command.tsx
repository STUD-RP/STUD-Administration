import { Command as CommandPrimitive } from "cmdk"
import { FormInputGroup, FormInputGroupAddon } from "../Form/FormInputGroup.tsx"
import { SearchIcon, CheckIcon } from "lucide-react"
import { classNames } from "../../configuration.ts"

export interface CommandProps extends React.ComponentProps<typeof CommandPrimitive> {}
export const Command: React.FC<CommandProps> = (props) => {
  const { className, ...rest } = props

  return (
    <CommandPrimitive
      data-slot="command"
      className={classNames(
        "size-full flex-col overflow-hidden rounded-xl p-1",
        "bg-background text-content-primary",
        className,
      )}
      {...rest}
    />
  )
}

export interface CommandInputProps extends React.ComponentProps<typeof CommandPrimitive.Input> {
  rightContent?: React.ReactNode
}
export const CommandInput: React.FC<CommandInputProps> = (props) => {
  const { className, rightContent, ...rest } = props

  return (
    <div data-slot="command-input-wrapper" className="flex items-center gap-1 p-1">
      <FormInputGroup className="h-8 flex-1 rounded-lg border border-border-default shadow-none *:data-[slot=input-group-addon]:pl-2">
        <CommandPrimitive.Input
          data-slot="command-input"
          className={classNames(
            "w-full text-sm outline-hidden disabled:cursor-not-allowed disabled:opacity-50",
            className,
          )}
          {...rest}
        />
        <FormInputGroupAddon>
          <SearchIcon className="size-5 shrink-0" />
        </FormInputGroupAddon>
      </FormInputGroup>

      {rightContent}
    </div>
  )
}

export interface CommandListProps extends React.ComponentProps<typeof CommandPrimitive.List> {}
export const CommandList: React.FC<CommandListProps> = (props) => {
  const { className, ...rest } = props

  return (
    <CommandPrimitive.List
      data-slot="command-list"
      className={classNames(
        "no-scrollbar max-h-72 scroll-py-1 overflow-x-hidden overflow-y-auto outline-none",
        className,
      )}
      {...rest}
    />
  )
}

export interface CommandEmptyProps extends React.ComponentProps<typeof CommandPrimitive.Empty> {}
export const CommandEmpty: React.FC<CommandEmptyProps> = (props) => {
  const { className, ...rest } = props

  return (
    <CommandPrimitive.Empty
      data-slot="command-empty"
      className={classNames("py-6 text-center text-sm", className)}
      {...rest}
    />
  )
}

export interface CommandGroupProps extends React.ComponentProps<typeof CommandPrimitive.Group> {}
export const CommandGroup: React.FC<CommandGroupProps> = (props) => {
  const { className, ...rest } = props

  return (
    <CommandPrimitive.Group
      data-slot="command-group"
      className={classNames(
        "overflow-hidden p-1 text-content-primary",
        "**:[[cmdk-group-heading]]:px-2 **:[[cmdk-group-heading]]:py-1.5 **:[[cmdk-group-heading]]:text-xs **:[[cmdk-group-heading]]:font-medium **:[[cmdk-group-heading]]:text-content-secondary",
        className,
      )}
      {...rest}
    />
  )
}

export interface CommandSeparatorProps extends React.ComponentProps<
  typeof CommandPrimitive.Separator
> {}
export const CommandSeparator: React.FC<CommandSeparatorProps> = (props) => {
  const { className, ...rest } = props

  return (
    <CommandPrimitive.Separator
      data-slot="command-separator"
      className={classNames("-mx-1 h-px w-auto bg-border-default", className)}
      {...rest}
    />
  )
}

export interface CommandItemProps extends React.ComponentProps<typeof CommandPrimitive.Item> {}
export const CommandItem: React.FC<CommandItemProps> = (props) => {
  const { className, children, ...rest } = props

  return (
    <CommandPrimitive.Item
      data-slot="command-item"
      className={classNames(
        "group/command-item relative flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm whitespace-nowrap text-content-primary outline-hidden select-none",
        "data-selected:bg-background-tint data-selected:text-primary data-selected:ring-1 data-selected:ring-border-primary/40 data-selected:ring-inset",
        "data-[disabled=true]:pointer-events-none data-[disabled=true]:opacity-50",
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        "in-data-[slot=dialog-content]:rounded-lg",
        className,
      )}
      {...rest}
    >
      {children}
      <CheckIcon className="ml-auto opacity-0 group-has-data-[slot=command-shortcut]/command-item:hidden group-data-[checked=true]/command-item:opacity-100" />
    </CommandPrimitive.Item>
  )
}

export interface CommandShortcutProps extends React.ComponentProps<"span"> {}
export const CommandShortcut: React.FC<CommandShortcutProps> = (props) => {
  const { className, ...rest } = props

  return (
    <span
      data-slot="command-shortcut"
      className={classNames(
        "ml-auto text-xs tracking-widest",
        "text-content-secondary group-data-selected/command-item:text-content-primary",
        className,
      )}
      {...rest}
    />
  )
}
