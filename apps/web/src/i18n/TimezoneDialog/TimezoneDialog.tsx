import type { User } from "@repo/models/AuthUser"
import type { Timezone } from "@repo/models/I18n"
import { getTimezoneLabel } from "@repo/models/I18n"
import { getTimeZone } from "@repo/utils/date"
import { useId } from "react"
import { useTranslations } from "use-intl"
import { Combobox } from "../../Design/Combobox/Combobox.tsx"
import { Dialog, DialogContent, DialogTitle } from "../../Design/Dialog/Dialog.tsx"
import { FormCheckbox } from "../../Design/Form/FormCheckbox.tsx"
import { FormField, FormFieldLabel } from "../../Design/Form/FormField.tsx"
import { TooltipInfo } from "../../Design/Tooltip/Tooltip.tsx"
import type { TimezoneMutationInput } from "../i18n.functions.ts"

export interface TimezoneDialogProps {
  isOpen: boolean
  onOpenChange: (isOpen: boolean) => void
  timezoneCurrent: Timezone
  timezones: readonly Timezone[]
  isTimezoneAutoDetected: User["timezoneAutoDetected"]
  onTimezoneChange: (input: TimezoneMutationInput) => Promise<void>
}
export const TimezoneDialog: React.FC<TimezoneDialogProps> = (props) => {
  const {
    isOpen,
    onOpenChange,
    timezoneCurrent,
    timezones,
    isTimezoneAutoDetected,
    onTimezoneChange,
  } = props

  const t = useTranslations()

  const timezoneFieldId = useId()
  const timezoneAutoDetectedFieldId = useId()

  const isTimezoneCurrentListed = timezones.includes(timezoneCurrent)
  const timezonesWithCurrent = isTimezoneCurrentListed ? timezones : [timezoneCurrent, ...timezones]
  const timezoneData = timezonesWithCurrent.map((timezone) => {
    return { label: getTimezoneLabel(timezone), value: timezone }
  })

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl" aria-describedby={undefined}>
        <DialogTitle className="sr-only">{t("User.timezone.label")}</DialogTitle>

        <div className="grid gap-x-5 gap-y-2 md:grid-cols-[1fr_auto]">
          <FormField className="md:contents">
            <div className="flex items-center gap-2 md:col-start-1 md:row-start-1">
              <FormFieldLabel htmlFor={timezoneFieldId}>{t("User.timezone.label")}</FormFieldLabel>
              <TooltipInfo
                label={t("User.timezone.description")}
                tooltipContentProps={{ className: "max-w-sm" }}
              />
            </div>

            <div className="md:col-start-1 md:row-start-2">
              <Combobox
                id={timezoneFieldId}
                isModal
                data={timezoneData}
                selectedValue={timezoneCurrent}
                disabled={isTimezoneAutoDetected}
                onSelect={async (timezone) => {
                  if (timezone == null) {
                    return
                  }
                  await onTimezoneChange({ timezone, timezoneAutoDetected: false })
                }}
              />
            </div>
          </FormField>

          <FormField className="flex-row items-center md:col-start-2 md:row-start-2 md:w-auto md:self-center">
            <FormCheckbox
              id={timezoneAutoDetectedFieldId}
              checked={isTimezoneAutoDetected}
              onCheckedChange={async (isChecked) => {
                const timezone = isChecked ? getTimeZone() : timezoneCurrent
                await onTimezoneChange({ timezone, timezoneAutoDetected: isChecked })
              }}
            />
            <FormFieldLabel htmlFor={timezoneAutoDetectedFieldId}>
              {t("User.timezoneAutoDetected.label")}
            </FormFieldLabel>
            <TooltipInfo
              label={t("User.timezoneAutoDetected.description")}
              tooltipContentProps={{ className: "max-w-sm" }}
            />
          </FormField>
        </div>
      </DialogContent>
    </Dialog>
  )
}
