import type { AssociationEditable, AssociationSubscription } from "@repo/models/Association"
import type { LogDataFields } from "@repo/models/LogData"
import type { Updateable } from "kysely"
import type { Database } from "../../tools/database/types.ts"

type AssociationAddressLogDataFields = Pick<
  LogDataFields["Association"],
  "addressStreet" | "addressZipCode" | "addressCity" | "addressCountryISO"
>

/**
 * Spreads the address into its prefixed columns, every column of the group set together or left `null` together.
 */
export const getAssociationAddressColumns = (
  address: AssociationEditable["address"],
): AssociationAddressLogDataFields => {
  return {
    addressStreet: address?.street ?? null,
    addressZipCode: address?.zipCode ?? null,
    addressCity: address?.city ?? null,
    addressCountryISO: address?.countryISO ?? null,
  }
}

type AssociationEditableColumns = Required<
  Pick<
    Updateable<Database["Association"]>,
    | "name"
    | "siret"
    | keyof AssociationAddressLogDataFields
    | "logoUrl"
    | "primaryColor"
    | "defaultVatRate"
    | "overdraftLimitCents"
    | "overdraftLimitCurrency"
    | "membershipFeeCents"
    | "membershipFeeCurrency"
  >
> & { name: AssociationEditable["name"] }

export const getAssociationColumns = (
  association: AssociationEditable,
): AssociationEditableColumns => {
  const {
    name,
    siret,
    address,
    logoUrl,
    primaryColor,
    defaultVatRate,
    overdraftLimit,
    membershipFee,
  } = association
  return {
    name,
    siret,
    ...getAssociationAddressColumns(address),
    logoUrl,
    primaryColor,
    defaultVatRate,
    overdraftLimitCents: overdraftLimit.cents,
    overdraftLimitCurrency: overdraftLimit.currency,
    membershipFeeCents: membershipFee.cents,
    membershipFeeCurrency: membershipFee.currency,
  }
}

type AssociationSubscriptionColumns = Required<
  Pick<
    Updateable<Database["Association"]>,
    "status" | "commissionRate" | "hostingFeeCents" | "hostingFeeCurrency"
  >
>

export const getAssociationSubscriptionColumns = (
  subscription: AssociationSubscription,
): AssociationSubscriptionColumns => {
  const { status, commissionRate, hostingFee } = subscription
  return {
    status,
    commissionRate,
    hostingFeeCents: hostingFee.cents,
    hostingFeeCurrency: hostingFee.currency,
  }
}
