import type { TicketMessageCreate } from "@repo/models/Ticket"
import { TicketMessageCreateZodObject } from "@repo/models/Ticket"
import { useSelector } from "@tanstack/react-form"
import { Send } from "lucide-react"
import { useTranslations } from "use-intl"
import { Button } from "../../../../Design/Button/Button.tsx"
import { FormTextareaField } from "../../../../Design/Form/FormTextareaField.tsx"
import { useFormZodI18n } from "../../../../Hook/useFormZodI18n.ts"

const TICKET_ANSWER_DEFAULT_VALUES: TicketMessageCreate = { body: "" }

export interface TicketAnswerFormUIProps {
  /** Resolves to whether the answer is sent. The typed text stays when it is not. */
  onAnswer: (message: TicketMessageCreate) => Promise<boolean>
}
export const TicketAnswerFormUI: React.FC<TicketAnswerFormUIProps> = (props) => {
  const { onAnswer } = props
  const t = useTranslations()

  const form = useFormZodI18n({
    schema: TicketMessageCreateZodObject,
    getFieldNameLabel: () => {
      return t("Ticket.addMessage.label")
    },
    defaultValues: TICKET_ANSWER_DEFAULT_VALUES,
    onSubmit: async ({ value, formApi }) => {
      const isAnswered = await onAnswer(TicketMessageCreateZodObject.parse(value))
      if (isAnswered) {
        formApi.reset()
      }
    },
  })

  const isSubmitting = useSelector(form.store, (state) => {
    return state.isSubmitting
  })

  return (
    <form
      noValidate
      onSubmit={async (event) => {
        event.preventDefault()
        await form.handleSubmit()
      }}
      className="flex flex-col gap-3"
    >
      <form.Field name="body">
        {(field) => {
          return (
            <FormTextareaField
              field={field}
              label={t("Ticket.addMessage.label")}
              isMandatory
              readOnly={isSubmitting}
            />
          )
        }}
      </form.Field>

      <Button type="submit" isLoading={isSubmitting} className="self-end">
        {isSubmitting ? <></> : <Send size={18} />}
        {t("Ticket.addMessage.action")}
      </Button>
    </form>
  )
}
