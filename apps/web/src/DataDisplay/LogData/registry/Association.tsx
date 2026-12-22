import type { IBAN, SIRET } from "@repo/models/Association"
import { formatIBAN, formatSIRET } from "@repo/models/Association"
import { Building2 } from "lucide-react"
import { LogDataCountryDisplay } from "../renderers/LogDataCountryDisplay.tsx"
import { LogDataStringDisplay } from "../renderers/LogDataStringDisplay.tsx"
import type { LogDataDisplayProps, LogDataEntityConfig } from "./_types.ts"

const SIRETDisplay: React.FC<LogDataDisplayProps<SIRET>> = (props) => {
  const { value } = props

  return <span className="tabular-nums">{formatSIRET(value)}</span>
}

const IBANDisplay: React.FC<LogDataDisplayProps<IBAN>> = (props) => {
  const { value } = props

  return <span className="tabular-nums">{formatIBAN(value)}</span>
}

export const ASSOCIATION_LOG_DATA_CONFIG: LogDataEntityConfig<"Association"> = {
  labelKey: "Association.label",
  Icon: Building2,
  getLinkProps: (associationId) => {
    return { to: "/user/associations/$associationId", params: { associationId } }
  },
  fields: {
    name: { labelKey: "Association.name.label", Display: LogDataStringDisplay },
    siret: { labelKey: "Association.siret.label", Display: SIRETDisplay },
    addressStreet: { labelKey: "Association.address.street", Display: LogDataStringDisplay },
    addressZipCode: { labelKey: "Association.address.zipCode", Display: LogDataStringDisplay },
    addressCity: { labelKey: "Association.address.city", Display: LogDataStringDisplay },
    addressCountryISO: {
      labelKey: "Association.address.countryISO",
      Display: LogDataCountryDisplay,
    },
    bankAccountHolderName: {
      labelKey: "Association.bankAccount.holderName",
      Display: LogDataStringDisplay,
    },
    bankAccountIBAN: { labelKey: "Association.bankAccount.iban", Display: IBANDisplay },
    bankAccountBIC: { labelKey: "Association.bankAccount.bic", Display: LogDataStringDisplay },
  },
}
