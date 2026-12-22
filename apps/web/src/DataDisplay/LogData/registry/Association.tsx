import type {
  Association,
  AssociationRate,
  AssociationStatus,
  IBAN,
  SIRET,
} from "@repo/models/Association"
import { formatIBAN, formatSIRET } from "@repo/models/Association"
import type { Price } from "@repo/models/I18n"
import { Building2 } from "lucide-react"
import { PercentDisplay } from "../../../i18n/PercentDisplay/PercentDisplay.tsx"
import { PriceDisplay } from "../../../i18n/PriceDisplay/PriceDisplay.tsx"
import { AssociationStatusBadge } from "../../Association/AssociationStatusBadge/AssociationStatusBadge.tsx"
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

const StatusDisplay: React.FC<LogDataDisplayProps<AssociationStatus>> = (props) => {
  const { value } = props

  return <AssociationStatusBadge status={value} />
}

const ColorDisplay: React.FC<LogDataDisplayProps<NonNullable<Association["primaryColor"]>>> = (
  props,
) => {
  const { value } = props

  return (
    <span className="flex items-center gap-2">
      <span
        aria-hidden="true"
        className="size-4 shrink-0 rounded border border-border-default"
        style={{ backgroundColor: value }}
      />
      {value}
    </span>
  )
}

const RateDisplay: React.FC<LogDataDisplayProps<AssociationRate>> = (props) => {
  const { value } = props

  return <PercentDisplay ratio={value} />
}

const LogDataPriceDisplay: React.FC<LogDataDisplayProps<Price>> = (props) => {
  const { value } = props

  return <PriceDisplay price={value} />
}

export const ASSOCIATION_LOG_DATA_CONFIG: LogDataEntityConfig<"Association"> = {
  labelKey: "Association.label",
  Icon: Building2,
  getLinkProps: (associationId) => {
    return { to: "/user/associations/$associationId", params: { associationId } }
  },
  fields: {
    name: { labelKey: "Association.name.label", Display: LogDataStringDisplay },
    status: { labelKey: "Association.status.label", Display: StatusDisplay },
    siret: { labelKey: "Association.siret.label", Display: SIRETDisplay },
    addressStreet: { labelKey: "Association.address.street", Display: LogDataStringDisplay },
    addressZipCode: { labelKey: "Association.address.zipCode", Display: LogDataStringDisplay },
    addressCity: { labelKey: "Association.address.city", Display: LogDataStringDisplay },
    addressCountryISO: {
      labelKey: "Association.address.countryISO",
      Display: LogDataCountryDisplay,
    },
    logoUrl: { labelKey: "Association.logoUrl.label", Display: LogDataStringDisplay },
    primaryColor: { labelKey: "Association.primaryColor.label", Display: ColorDisplay },
    defaultVatRate: { labelKey: "Association.defaultVatRate.label", Display: RateDisplay },
    overdraftLimit: { labelKey: "Association.overdraftLimit.label", Display: LogDataPriceDisplay },
    membershipFee: { labelKey: "Association.membershipFee.label", Display: LogDataPriceDisplay },
    commissionRate: { labelKey: "Association.commissionRate.label", Display: RateDisplay },
    hostingFee: { labelKey: "Association.hostingFee.label", Display: LogDataPriceDisplay },
    bankAccountHolderName: {
      labelKey: "Association.bankAccount.holderName",
      Display: LogDataStringDisplay,
    },
    bankAccountIBAN: { labelKey: "Association.bankAccount.iban", Display: IBANDisplay },
    bankAccountBIC: { labelKey: "Association.bankAccount.bic", Display: LogDataStringDisplay },
    sumupAccountMerchantCode: {
      labelKey: "Association.sumupAccount.merchantCode",
      Display: LogDataStringDisplay,
    },
    sumupAccountApiKey: {
      labelKey: "Association.sumupAccount.apiKey",
      Display: LogDataStringDisplay,
    },
  },
}
