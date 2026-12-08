import { Popover as PopoverPrimitive } from "radix-ui"
import { classNames } from "../../configuration.ts"

export interface PopoverProps extends React.ComponentProps<typeof PopoverPrimitive.Root> {}
export const Popover: React.FC<PopoverProps> = (props) => {
  return <PopoverPrimitive.Root data-slot="popover" {...props} />
}

export interface PopoverTriggerProps extends React.ComponentProps<
  typeof PopoverPrimitive.Trigger
> {}
export const PopoverTrigger: React.FC<PopoverTriggerProps> = (props) => {
  return <PopoverPrimitive.Trigger data-slot="popover-trigger" {...props} />
}

export interface PopoverContentProps extends React.ComponentProps<typeof PopoverPrimitive.Content> {
  align?: "center" | "end" | "start"
  sideOffset?: number
}
export const PopoverContent: React.FC<PopoverContentProps> = (props) => {
  const { className, align = "center", sideOffset = 4, onOpenAutoFocus, ...rest } = props

  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Content
        data-slot="popover-content"
        align={align}
        sideOffset={sideOffset}
        className={classNames(
          "z-50 w-72 origin-(--radix-popover-content-transform-origin) rounded-md p-4 text-sm shadow-md outline-hidden",
          "bg-background text-content-primary ring-1 ring-border-default",
          "flex flex-col gap-4",
          "data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
          "data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2",
          className,
        )}
        onOpenAutoFocus={
          onOpenAutoFocus ??
          ((event) => {
            event.preventDefault()
          })
        }
        {...rest}
      />
    </PopoverPrimitive.Portal>
  )
}

export interface PopoverAnchorProps extends React.ComponentProps<typeof PopoverPrimitive.Anchor> {}
export const PopoverAnchor: React.FC<PopoverAnchorProps> = (props) => {
  return <PopoverPrimitive.Anchor data-slot="popover-anchor" {...props} />
}

export interface PopoverHeaderProps extends React.ComponentProps<"div"> {}
export const PopoverHeader: React.FC<PopoverHeaderProps> = (props) => {
  const { className, ...rest } = props

  return (
    <div
      data-slot="popover-header"
      className={classNames("flex flex-col gap-1 text-sm", className)}
      {...rest}
    />
  )
}

export interface PopoverTitleProps extends React.ComponentProps<"h2"> {}
export const PopoverTitle: React.FC<PopoverTitleProps> = (props) => {
  const { className, ...rest } = props

  return (
    <div data-slot="popover-title" className={classNames("font-medium", className)} {...rest} />
  )
}

export interface PopoverDescriptionProps extends React.ComponentProps<"p"> {}
export const PopoverDescription: React.FC<PopoverDescriptionProps> = (props) => {
  const { className, ...rest } = props

  return (
    <p
      data-slot="popover-description"
      className={classNames("text-content-secondary", className)}
      {...rest}
    />
  )
}
