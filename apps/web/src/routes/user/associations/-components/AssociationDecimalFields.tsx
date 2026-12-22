import type { Currency } from "@repo/models/I18n"
import { CURRENCY_DEFAULT } from "@repo/models/I18n"
import type { OmitStrict } from "@repo/utils/type"
import type { FormInputFieldProps } from "../../../../Design/Form/FormInputField.tsx"
import { FormInputField } from "../../../../Design/Form/FormInputField.tsx"

const CURRENCY_SYMBOLS = { EUR: "€" } as const satisfies Record<Currency, string>

export interface AssociationDecimalFieldProps extends OmitStrict<
  FormInputFieldProps,
  "addon" | "inputMode" | "className" | "isMandatory"
> {}

export const AssociationRateField: React.FC<AssociationDecimalFieldProps> = (props) => {
  return (
    <FormInputField {...props} isMandatory inputMode="decimal" className="tabular-nums" addon="%" />
  )
}

export const AssociationPriceField: React.FC<AssociationDecimalFieldProps> = (props) => {
  return (
    <FormInputField
      {...props}
      isMandatory
      inputMode="decimal"
      className="tabular-nums"
      addon={CURRENCY_SYMBOLS[CURRENCY_DEFAULT]}
    />
  )
}
