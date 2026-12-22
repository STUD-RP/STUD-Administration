import type { AssociationSummary } from "@repo/models/Association"
import type { TicketCategory, TicketCreateInput } from "@repo/models/Ticket"
import {
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  TICKET_PRIORITY_DEFAULT,
  TicketCreateInputZodObject,
} from "@repo/models/Ticket"
import { deduplicateBy } from "@repo/utils/array"
import type { OmitStrict } from "@repo/utils/type"
import { useSelector } from "@tanstack/react-form"
import { Link } from "@tanstack/react-router"
import { LifeBuoy, Send, X } from "lucide-react"
import { useState } from "react"
import { useTranslations } from "use-intl"
import { Button } from "../../../../Design/Button/Button.tsx"
import { Combobox } from "../../../../Design/Combobox/Combobox.tsx"
import { FormActionsContainer } from "../../../../Design/Form/FormActions.tsx"
import { FormField, FormFieldError, FormFieldLabel } from "../../../../Design/Form/FormField.tsx"
import { FormInputField } from "../../../../Design/Form/FormInputField.tsx"
import { FormSectionCard, FormSectionRow } from "../../../../Design/Form/FormSectionCard.tsx"
import { FormTextareaField } from "../../../../Design/Form/FormTextareaField.tsx"
import {
  getIsFieldErrorVisible,
  handleFieldChangeAndLeave,
  useFormZodI18n,
} from "../../../../Hook/useFormZodI18n.ts"
import type { UseInfiniteSearchOutput } from "../../../../Hook/useInfiniteSearch.ts"
import { TicketPriorityBadge } from "./TicketPriorityBadge.tsx"

const TICKET_FIELD_LABEL_KEYS = {
  associationId: "Ticket.association.label",
  subject: "Ticket.subject.label",
  category: "Ticket.category.label",
  priority: "Ticket.priority.label",
  message: "Ticket.create.message",
} as const satisfies Record<keyof TicketCreateInput, string>

interface TicketCreateFormValues extends OmitStrict<
  TicketCreateInput,
  "associationId" | "category"
> {
  associationId: AssociationSummary["id"] | null
  category: TicketCategory | null
}

export interface TicketCreateFormUIProps {
  /** The only association the user can open a ticket for, `null` when they choose one. */
  associationOnly: AssociationSummary | null
  associationSearch: UseInfiniteSearchOutput<AssociationSummary>
  onCreate: (ticketCreate: TicketCreateInput) => Promise<void>
}

export const TicketCreateFormUI: React.FC<TicketCreateFormUIProps> = (props) => {
  const { associationOnly, associationSearch, onCreate } = props
  const t = useTranslations()

  const [associationPicked, setAssociationPicked] = useState<AssociationSummary | null>(null)
  const associationOptions = deduplicateBy(
    associationPicked == null
      ? associationSearch.items
      : [...associationSearch.items, associationPicked],
    (association) => {
      return association.id
    },
  )

  const defaultValues: TicketCreateFormValues = {
    associationId: associationOnly?.id ?? null,
    subject: "",
    category: null,
    priority: TICKET_PRIORITY_DEFAULT,
    message: "",
  }
  const form = useFormZodI18n<typeof TicketCreateInputZodObject, TicketCreateFormValues>({
    schema: TicketCreateInputZodObject,
    getFieldNameLabel: (fieldName) => {
      return t(TICKET_FIELD_LABEL_KEYS[fieldName as keyof TicketCreateInput])
    },
    defaultValues,
    onSubmit: async ({ value }) => {
      await onCreate(TicketCreateInputZodObject.parse(value))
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
      className="flex flex-col gap-5"
    >
      <FormSectionCard title={t("Ticket.create.section")} icon={<LifeBuoy size={18} />}>
        <FormSectionRow>
          {associationOnly == null ? (
            <form.Field name="associationId">
              {(field) => {
                const isInvalid = getIsFieldErrorVisible(field)
                return (
                  <FormField data-invalid={isInvalid}>
                    <FormFieldLabel htmlFor={field.name} isMandatory>
                      {t("Ticket.association.label")}
                    </FormFieldLabel>
                    <Combobox
                      id={field.name}
                      data={associationOptions.map((association) => {
                        return { value: association.id, label: association.name }
                      })}
                      selectedValue={field.state.value}
                      onSelect={(associationId) => {
                        handleFieldChangeAndLeave(field, associationId)
                        setAssociationPicked(
                          associationOptions.find((association) => {
                            return association.id === associationId
                          }) ?? null,
                        )
                      }}
                      aria-invalid={isInvalid}
                      search={associationSearch.search}
                    />
                    {isInvalid ? <FormFieldError errors={field.state.meta.errors} /> : <></>}
                  </FormField>
                )
              }}
            </form.Field>
          ) : (
            <></>
          )}

          <form.Field name="category">
            {(field) => {
              const isInvalid = getIsFieldErrorVisible(field)
              return (
                <FormField data-invalid={isInvalid}>
                  <FormFieldLabel htmlFor={field.name} isMandatory>
                    {t("Ticket.category.label")}
                  </FormFieldLabel>
                  <Combobox
                    id={field.name}
                    data={TICKET_CATEGORIES.map((category) => {
                      return { value: category, label: t(`Ticket.category.values.${category}`) }
                    })}
                    selectedValue={field.state.value}
                    onSelect={(category) => {
                      handleFieldChangeAndLeave(field, category)
                    }}
                    aria-invalid={isInvalid}
                  />
                  {isInvalid ? <FormFieldError errors={field.state.meta.errors} /> : <></>}
                </FormField>
              )
            }}
          </form.Field>

          <form.Field name="priority">
            {(field) => {
              return (
                <FormField>
                  <FormFieldLabel htmlFor={field.name} isMandatory>
                    {t("Ticket.priority.label")}
                  </FormFieldLabel>
                  <Combobox
                    id={field.name}
                    data={TICKET_PRIORITIES.map((priority) => {
                      return {
                        value: priority,
                        label: t(`Ticket.priority.values.${priority}`),
                        display: <TicketPriorityBadge priority={priority} />,
                      }
                    })}
                    selectedValue={field.state.value}
                    onSelect={(priority) => {
                      if (priority == null) {
                        return
                      }
                      handleFieldChangeAndLeave(field, priority)
                    }}
                  />
                </FormField>
              )
            }}
          </form.Field>
        </FormSectionRow>

        <form.Field name="subject">
          {(field) => {
            return (
              <FormInputField
                field={field}
                label={t("Ticket.subject.label")}
                isMandatory
                type="text"
                autoComplete="off"
              />
            )
          }}
        </form.Field>

        <form.Field name="message">
          {(field) => {
            return (
              <FormTextareaField
                field={field}
                label={t("Ticket.create.message")}
                description={t("Ticket.create.messageDescription")}
                isMandatory
              />
            )
          }}
        </form.Field>
      </FormSectionCard>

      <FormActionsContainer>
        <Button variant="subtle" asChild>
          <Link to="/user/tickets">
            <X size={18} />
            {t("actions.cancel")}
          </Link>
        </Button>

        <Button type="submit" isLoading={isSubmitting}>
          {isSubmitting ? <></> : <Send size={18} />}
          {t("Ticket.create.action")}
        </Button>
      </FormActionsContainer>
    </form>
  )
}
