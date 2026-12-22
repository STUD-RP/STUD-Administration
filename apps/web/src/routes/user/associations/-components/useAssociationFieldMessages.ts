import type {
  AssociationAddress,
  AssociationBankAccount,
  AssociationCreate,
  AssociationSubscription,
  AssociationSumupAccount,
} from "@repo/models/Association"
import { useTranslations } from "use-intl"
import type * as z from "zod"
import type { UseFormZodI18nInput } from "../../../../Hook/useFormZodI18n.ts"

type AssociationFieldName =
  | Exclude<keyof AssociationCreate, "address">
  | keyof AssociationAddress
  | keyof AssociationSubscription
  | keyof AssociationBankAccount
  | keyof AssociationSumupAccount
  | "apiKey"

const ASSOCIATION_FIELD_LABEL_KEYS = {
  slug: "Association.slug.label",
  name: "Association.name.label",
  siret: "Association.siret.label",
  street: "Association.address.street",
  zipCode: "Association.address.zipCode",
  city: "Association.address.city",
  countryISO: "Association.address.countryISO",
  logoUrl: "Association.logoUrl.label",
  primaryColor: "Association.primaryColor.label",
  defaultVatRate: "Association.defaultVatRate.label",
  overdraftLimit: "Association.overdraftLimit.label",
  membershipFee: "Association.membershipFee.label",
  status: "Association.status.label",
  commissionRate: "Association.commissionRate.label",
  hostingFee: "Association.hostingFee.label",
  holderName: "Association.bankAccount.holderName",
  iban: "Association.bankAccount.iban",
  bic: "Association.bankAccount.bic",
  merchantCode: "Association.sumupAccount.merchantCode",
  apiKey: "Association.sumupAccount.apiKey",
} as const satisfies Record<AssociationFieldName, string>

const ASSOCIATION_FIELD_INVALID_MESSAGE_KEYS = {
  slug: "Association.slug.invalid",
  siret: "Association.siret.invalid",
  logoUrl: "Association.logoUrl.invalid",
  primaryColor: "Association.primaryColor.invalid",
  defaultVatRate: "Association.rateInvalid",
  commissionRate: "Association.rateInvalid",
  overdraftLimit: "Association.priceInvalid",
  membershipFee: "Association.priceInvalid",
  hostingFee: "Association.priceInvalid",
  cents: "Association.priceInvalid",
  iban: "Association.bankAccount.ibanInvalid",
  bic: "Association.bankAccount.bicInvalid",
} as const satisfies Partial<Record<AssociationFieldName | "cents", string>>

const getHasInvalidMessage = (
  fieldName: string,
): fieldName is keyof typeof ASSOCIATION_FIELD_INVALID_MESSAGE_KEYS => {
  return Object.hasOwn(ASSOCIATION_FIELD_INVALID_MESSAGE_KEYS, fieldName)
}

export type UseAssociationFieldMessagesOutput = Required<
  Pick<UseFormZodI18nInput<z.ZodType>, "getFieldNameLabel" | "getFieldInvalidMessage">
>

export const useAssociationFieldMessages = (): UseAssociationFieldMessagesOutput => {
  const t = useTranslations()

  return {
    getFieldNameLabel: (fieldName) => {
      return t(ASSOCIATION_FIELD_LABEL_KEYS[fieldName as AssociationFieldName])
    },
    getFieldInvalidMessage: (fieldName) => {
      return getHasInvalidMessage(fieldName)
        ? t(ASSOCIATION_FIELD_INVALID_MESSAGE_KEYS[fieldName])
        : undefined
    },
  }
}
