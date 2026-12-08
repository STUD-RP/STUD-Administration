import { Dialog as DialogPrimitive } from "radix-ui"
import { XIcon } from "lucide-react"
import { classNames } from "../../configuration.ts"
import { Button } from "../Button/Button.tsx"
import { Tooltip, TooltipContent, TooltipTrigger } from "../Tooltip/Tooltip.tsx"
import { useTranslations } from "use-intl"

export interface DialogProps extends React.ComponentProps<typeof DialogPrimitive.Root> {}
export const Dialog: React.FC<DialogProps> = (props) => {
  return <DialogPrimitive.Root data-slot="dialog" {...props} />
}

export interface DialogTriggerProps extends React.ComponentProps<typeof DialogPrimitive.Trigger> {}
export const DialogTrigger: React.FC<DialogTriggerProps> = (props) => {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />
}

export interface DialogPortalProps extends React.ComponentProps<typeof DialogPrimitive.Portal> {}
export const DialogPortal: React.FC<DialogPortalProps> = (props) => {
  return <DialogPrimitive.Portal data-slot="dialog-portal" {...props} />
}

export interface DialogCloseProps extends React.ComponentProps<typeof DialogPrimitive.Close> {}
export const DialogClose: React.FC<DialogCloseProps> = (props) => {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />
}

export interface DialogOverlayProps extends React.ComponentProps<typeof DialogPrimitive.Overlay> {}
export const DialogOverlay: React.FC<DialogOverlayProps> = (props) => {
  const { className, ...rest } = props

  return (
    <DialogPrimitive.Overlay
      data-slot="dialog-overlay"
      className={classNames(
        "fixed inset-0 isolate z-50 bg-black/10 duration-100 supports-backdrop-filter:backdrop-blur-xs",
        "data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0",
        className,
      )}
      {...rest}
    />
  )
}

export interface DialogContentProps extends React.ComponentProps<typeof DialogPrimitive.Content> {
  showCloseButton?: boolean
}
export const DialogContent: React.FC<DialogContentProps> = (props) => {
  const { className, children, showCloseButton = true, onOpenAutoFocus, ...rest } = props

  const t = useTranslations()

  return (
    <DialogPortal>
      <DialogOverlay />
      <DialogPrimitive.Content
        data-slot="dialog-content"
        className={classNames(
          "fixed top-1/2 left-1/2 z-50 max-h-[calc(100dvh-2rem)] w-full max-w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 gap-6 rounded-xl p-6 text-sm duration-100 sm:max-w-md",
          "overflow-y-auto overscroll-contain",
          "bg-background text-content-primary ring-1 ring-border-default",
          "data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
          className,
        )}
        onOpenAutoFocus={
          onOpenAutoFocus ??
          ((event) => {
            event.preventDefault()
          })
        }
        {...rest}
      >
        {children}
        {showCloseButton ? (
          <div className="absolute top-4 right-4 z-10">
            <Tooltip>
              <TooltipTrigger asChild>
                <DialogPrimitive.Close data-slot="dialog-close" asChild>
                  <Button variant="ghost" className="rounded-full bg-background/80 p-1">
                    <XIcon />
                    <span className="sr-only">{t("actions.close")}</span>
                  </Button>
                </DialogPrimitive.Close>
              </TooltipTrigger>
              <TooltipContent side="left">
                <p>{t("actions.close")}</p>
              </TooltipContent>
            </Tooltip>
          </div>
        ) : (
          <></>
        )}
      </DialogPrimitive.Content>
    </DialogPortal>
  )
}

export interface DialogHeaderProps extends React.ComponentProps<"div"> {}
export const DialogHeader: React.FC<DialogHeaderProps> = (props) => {
  const { className, ...rest } = props

  return (
    <div
      data-slot="dialog-header"
      className={classNames("mb-4 flex flex-col gap-2", className)}
      {...rest}
    />
  )
}

export interface DialogFooterProps extends React.ComponentProps<"div"> {
  showCloseButton?: boolean
}
export const DialogFooter: React.FC<DialogFooterProps> = (props) => {
  const { className, showCloseButton = false, children, ...rest } = props

  const t = useTranslations()

  return (
    <div
      data-slot="dialog-footer"
      className={classNames("flex flex-col-reverse gap-2 sm:flex-row sm:justify-end", className)}
      {...rest}
    >
      {children}
      {showCloseButton ? (
        <DialogPrimitive.Close asChild>
          <Button variant="subtle">{t("actions.close")}</Button>
        </DialogPrimitive.Close>
      ) : (
        <></>
      )}
    </div>
  )
}

export interface DialogTitleProps extends React.ComponentProps<typeof DialogPrimitive.Title> {}
export const DialogTitle: React.FC<DialogTitleProps> = (props) => {
  const { className, ...rest } = props

  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={classNames("text-xl leading-none font-bold text-content-primary", className)}
      {...rest}
    />
  )
}

export interface DialogDescriptionProps extends React.ComponentProps<
  typeof DialogPrimitive.Description
> {}
export const DialogDescription: React.FC<DialogDescriptionProps> = (props) => {
  const { className, ...rest } = props

  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={classNames(
        "text-sm",
        "*:[a]:underline *:[a]:underline-offset-3 *:[a]:hover:text-content-primary",
        className,
      )}
      {...rest}
    />
  )
}
