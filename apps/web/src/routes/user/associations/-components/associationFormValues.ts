import type { AssociationAddress, AssociationCreate } from "@repo/models/Association"
import {
  AssociationAddressZodObject,
  AssociationCreateZodObject,
  AssociationZod,
  formatSIRET,
  SIRETZod,
} from "@repo/models/Association"
import type { I18nLocale } from "@repo/models/I18n"
import { CURRENCY_DEFAULT } from "@repo/models/I18n"
import {
  getPriceInputValue,
  getRateInputValue,
  PriceInputZod,
  RateInputZod,
} from "./associationDecimalInputs.ts"
import { getNullWhenEmptyZod } from "./getNullWhenEmptyZod.ts"

export const ASSOCIATION_EMPTY: AssociationCreate = {
  slug: "",
  name: "",
  siret: null,
  address: null,
  logoUrl: null,
  primaryColor: null,
  defaultVatRate: 0,
  overdraftLimit: { cents: 0, currency: CURRENCY_DEFAULT },
  membershipFee: { cents: 0, currency: CURRENCY_DEFAULT },
}

export interface AssociationFormValues extends Pick<AssociationCreate, "slug" | "name"> {
  siret: string
  address: Omit<AssociationAddress, "countryISO"> & {
    countryISO: AssociationAddress["countryISO"] | null
  }
  logoUrl: string
  primaryColor: string
  defaultVatRate: string
  overdraftLimit: string
  membershipFee: string
}

const ADDRESS_EMPTY: AssociationFormValues["address"] = {
  street: "",
  zipCode: "",
  city: "",
  countryISO: null,
}

export const AssociationFormZodObject = AssociationCreateZodObject.extend({
  siret: getNullWhenEmptyZod(SIRETZod),
  address: getNullWhenEmptyZod(AssociationAddressZodObject),
  logoUrl: getNullWhenEmptyZod(AssociationZod.logoUrl),
  primaryColor: getNullWhenEmptyZod(AssociationZod.primaryColor),
  defaultVatRate: RateInputZod,
  overdraftLimit: PriceInputZod,
  membershipFee: PriceInputZod,
})

export const getAssociationFormValues = (
  association: AssociationCreate,
  i18nLocale: I18nLocale,
): AssociationFormValues => {
  return {
    slug: association.slug,
    name: association.name,
    siret: association.siret == null ? "" : formatSIRET(association.siret),
    address: association.address ?? ADDRESS_EMPTY,
    logoUrl: association.logoUrl ?? "",
    primaryColor: association.primaryColor ?? "",
    defaultVatRate: getRateInputValue(association.defaultVatRate, i18nLocale),
    overdraftLimit: getPriceInputValue(association.overdraftLimit, i18nLocale),
    membershipFee: getPriceInputValue(association.membershipFee, i18nLocale),
  }
}
