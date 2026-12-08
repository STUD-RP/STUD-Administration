import { Dialog as SheetPrimitive } from "radix-ui"
import { classNames } from "../../configuration.ts"

export interface SheetProps extends React.ComponentProps<typeof SheetPrimitive.Root> {}
export const Sheet: React.FC<SheetProps> = (props) => {
  return <SheetPrimitive.Root data-slot="sheet" {...props} />
}

export interface SheetTriggerProps extends React.ComponentProps<typeof SheetPrimitive.Trigger> {}
export const SheetTrigger: React.FC<SheetTriggerProps> = (props) => {
  return <SheetPrimitive.Trigger data-slot="sheet-trigger" {...props} />
}

const SHEET_SIDES = ["top", "right", "bottom", "left"] as const
type SheetSide = (typeof SHEET_SIDES)[number]

export interface SheetContentProps extends React.ComponentProps<typeof SheetPrimitive.Content> {
  side?: SheetSide
}
export const SheetContent: React.FC<SheetContentProps> = (props) => {
  const { className, side = "right", ...rest } = props

  return (
    <SheetPrimitive.Portal>
      <SheetPrimitive.Overlay
        data-slot="sheet-overlay"
        className="fixed inset-0 z-50 bg-black/10 duration-100 supports-backdrop-filter:backdrop-blur-xs data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0"
      />
      <SheetPrimitive.Content
        data-slot="sheet-content"
        data-side={side}
        className={classNames(
          "fixed z-50 flex flex-col gap-4 bg-background text-sm shadow-lg duration-200 ease-in-out",
          "data-[side=bottom]:inset-x-0 data-[side=bottom]:bottom-0 data-[side=bottom]:h-auto data-[side=left]:inset-y-0 data-[side=left]:left-0 data-[side=left]:h-full data-[side=left]:w-3/4 data-[side=right]:inset-y-0 data-[side=right]:right-0 data-[side=right]:h-full data-[side=right]:w-3/4 data-[side=top]:inset-x-0 data-[side=top]:top-0 data-[side=top]:h-auto data-[side=left]:sm:max-w-sm data-[side=right]:sm:max-w-sm",
          "data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0",
          "data-[side=bottom]:data-open:slide-in-from-bottom-10 data-[side=left]:data-open:slide-in-from-left-10 data-[side=right]:data-open:slide-in-from-right-10 data-[side=top]:data-open:slide-in-from-top-10 data-[side=bottom]:data-closed:slide-out-to-bottom-10 data-[side=left]:data-closed:slide-out-to-left-10 data-[side=right]:data-closed:slide-out-to-right-10 data-[side=top]:data-closed:slide-out-to-top-10",
          className,
        )}
        {...rest}
      />
    </SheetPrimitive.Portal>
  )
}

export interface SheetTitleProps extends React.ComponentProps<typeof SheetPrimitive.Title> {}
export const SheetTitle: React.FC<SheetTitleProps> = (props) => {
  const { className, ...rest } = props

  return (
    <SheetPrimitive.Title
      data-slot="sheet-title"
      className={classNames("font-medium text-content-primary", className)}
      {...rest}
    />
  )
}
