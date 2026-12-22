import { Check, TriangleAlert, X } from "lucide-react"
import { useTranslations } from "use-intl"
import { classNames } from "../../configuration.ts"
import type { ButtonProps } from "../Button/Button.tsx"
import { Button } from "../Button/Button.tsx"
import type { DialogContentProps } from "./Dialog.tsx"
import {
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "./Dialog.tsx"

export type DialogConfirmVariant = "danger" | "success" | "warning"

export interface DialogConfirmContentProps
  extends React.PropsWithChildren, Pick<DialogContentProps, "onCloseAutoFocus"> {
  title?: React.ReactNode

  /** `null` removes the description line entirely. */
  areYouSureText?: React.ReactNode | null
  confirmText?: React.ReactNode
  confirmVariant?: ButtonProps["variant"]
  confirmLeftIcon?: React.ReactNode
  cancelText?: React.ReactNode
  variant?: DialogConfirmVariant
  isReversible?: boolean
  isLoading?: boolean
  onConfirm?: () => Promise<void> | void
  className?: string
}
export const DialogConfirmContent: React.FC<DialogConfirmContentProps> = (props) => {
  const t = useTranslations()
  const {
    title = t("actions.delete"),
    areYouSureText = t("dialog.delete.areYouSure"),
    confirmText = t("actions.delete"),
    confirmVariant = "primary",
    confirmLeftIcon,
    cancelText = t("actions.cancel"),
    variant = "danger",
    isReversible = false,
    isLoading = false,
    onConfirm,
    onCloseAutoFocus,
    className,
    children,
  } = props

  const isWarning = variant === "warning"

  return (
    <DialogContent
      className={classNames(
        "sm:w-auto sm:min-w-fit",
        { "ring-2 ring-state-warning": isWarning },
        className,
      )}
      showCloseButton={false}
      onCloseAutoFocus={onCloseAutoFocus}
      {...(areYouSureText == null ? { "aria-describedby": undefined } : {})}
    >
      <DialogHeader className="text-center">
        {isWarning ? (
          <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-state-warning/20 text-state-warning-strong">
            <TriangleAlert size={32} aria-hidden />
          </span>
        ) : (
          <></>
        )}
        <DialogTitle
          className={classNames("mx-auto max-w-md leading-tight text-balance wrap-anywhere", {
            "text-state-warning-strong": isWarning,
          })}
        >
          {title}
        </DialogTitle>
        {areYouSureText == null ? (
          <></>
        ) : (
          <DialogDescription className="mt-1">{areYouSureText}</DialogDescription>
        )}
        {isReversible ? (
          <></>
        ) : (
          <p className="text-sm font-semibold text-state-error">{t("dialog.irreversible")}</p>
        )}
      </DialogHeader>

      {children}

      <div className="mt-2 grid grid-cols-2 gap-4 sm:flex sm:justify-center">
        <DialogClose asChild>
          <Button className="sm:min-w-40" variant="subtle" disabled={isLoading}>
            <X size={20} />
            {cancelText}
          </Button>
        </DialogClose>

        <Button
          className="sm:min-w-40"
          variant={confirmVariant}
          isLoading={isLoading}
          onClick={onConfirm}
        >
          {isLoading ? <></> : (confirmLeftIcon ?? <Check size={20} />)}
          {confirmText}
        </Button>
      </div>
    </DialogContent>
  )
}
