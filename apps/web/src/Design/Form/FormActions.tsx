import { Check, X } from "lucide-react"
import { useTranslations } from "use-intl"
import { Button } from "../Button/Button.tsx"

export interface FormActionsContainerProps extends React.PropsWithChildren {}
/** Sticky actions bar, staying in view at the bottom of the page. */
export const FormActionsContainer: React.FC<FormActionsContainerProps> = (props) => {
  const { children } = props

  return (
    <div className="sticky bottom-0 z-20 flex items-center justify-center gap-3 border-t border-border-default bg-background py-4 print:hidden">
      {children}
    </div>
  )
}

export interface FormActionsProps {
  isChanged: boolean
  isSubmitting: boolean
  onCancel: () => void
  saveButtonRef?: React.Ref<HTMLButtonElement>
}

export const FormActions: React.FC<FormActionsProps> = (props) => {
  const { isChanged, isSubmitting, onCancel, saveButtonRef } = props
  const t = useTranslations()

  return (
    <FormActionsContainer>
      <Button
        type="button"
        variant="subtle"
        disabled={!isChanged || isSubmitting}
        onClick={onCancel}
      >
        <X size={18} />
        {t("actions.cancel")}
      </Button>

      <Button ref={saveButtonRef} type="submit" isLoading={isSubmitting} disabled={!isChanged}>
        {isSubmitting ? <></> : <Check size={18} />}
        {t("actions.save")}
      </Button>
    </FormActionsContainer>
  )
}
