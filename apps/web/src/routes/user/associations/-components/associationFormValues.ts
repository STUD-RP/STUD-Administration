import type {
  AssociationAddress,
  AssociationBankAccount,
  AssociationEditable,
} from "@repo/models/Association"
import {
  AssociationAddressZodObject,
  AssociationBankAccountZodObject,
  AssociationEditableZodObject,
  formatIBAN,
  formatSIRET,
  SIRETZod,
} from "@repo/models/Association"
import { getIsEmptyValue } from "@repo/utils/object"
import * as z from "zod"

export const ASSOCIATION_EMPTY: AssociationEditable = {
  name: "",
  siret: null,
  address: null,
  bankAccount: null,
}

export interface AssociationFormValues {
  name: AssociationEditable["name"]
  siret: string
  address: Omit<AssociationAddress, "countryISO"> & {
    countryISO: AssociationAddress["countryISO"] | null
  }
  bankAccount: AssociationBankAccount
}

const ADDRESS_EMPTY: AssociationFormValues["address"] = {
  street: "",
  zipCode: "",
  city: "",
  countryISO: null,
}

const BANK_ACCOUNT_EMPTY: AssociationFormValues["bankAccount"] = {
  holderName: "",
  iban: "",
  bic: "",
}

export const getIsGroupEmpty = (group: object): boolean => {
  return Object.values(group).every((value) => {
    return getIsEmptyValue(value)
  })
}

const getNullWhenEmptyZod = <Schema extends z.ZodType>(
  schema: Schema,
): z.ZodPreprocess<z.ZodNullable<Schema>> => {
  return z.preprocess((value) => {
    const isEmpty =
      typeof value === "object" && value != null ? getIsGroupEmpty(value) : getIsEmptyValue(value)
    return isEmpty ? null : value
  }, schema.nullable())
}

export const AssociationFormZodObject = AssociationEditableZodObject.extend({
  siret: getNullWhenEmptyZod(SIRETZod),
  address: getNullWhenEmptyZod(AssociationAddressZodObject),
  bankAccount: getNullWhenEmptyZod(AssociationBankAccountZodObject),
})

export const getAssociationFormValues = (
  association: AssociationEditable,
): AssociationFormValues => {
  const { name, siret, address, bankAccount } = association
  return {
    name,
    siret: siret == null ? "" : formatSIRET(siret),
    address: address ?? ADDRESS_EMPTY,
    bankAccount:
      bankAccount == null
        ? BANK_ACCOUNT_EMPTY
        : { ...bankAccount, iban: formatIBAN(bankAccount.iban) },
  }
}
