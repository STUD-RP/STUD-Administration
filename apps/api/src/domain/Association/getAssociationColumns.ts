import type { Association } from "@repo/models/Association"
import type { Insertable } from "kysely"
import type { Database } from "../../tools/database/types.ts"

export type AssociationSettings = Pick<Association, "siret" | "address" | "bankAccount">

export interface AssociationColumnsInput extends Partial<AssociationSettings> {
  id?: Association["id"]
  name: Association["name"]
}

type AssociationInsertable = Insertable<Database["Association"]>
type AssociationColumns = Required<Omit<AssociationInsertable, "id">> &
  Pick<AssociationInsertable, "id">

/**
 * Spreads the address and the bank account into their prefixed columns, every column of a group set together or left `null` together.
 */
export const getAssociationColumns = (input: AssociationColumnsInput): AssociationColumns => {
  const { id, name, siret = null, address = null, bankAccount = null } = input
  return {
    id,
    name,
    siret,
    addressStreet: address?.street ?? null,
    addressZipCode: address?.zipCode ?? null,
    addressCity: address?.city ?? null,
    addressCountryISO: address?.countryISO ?? null,
    bankAccountHolderName: bankAccount?.holderName ?? null,
    bankAccountIBAN: bankAccount?.iban ?? null,
    bankAccountBIC: bankAccount?.bic ?? null,
  }
}
