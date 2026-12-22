import { INTEGER_SIGNED_32_BIT_MAXIMUM } from "@repo/utils/math"
import { getIsSlug, slugify } from "@repo/utils/string"
import * as z from "zod"
import {
  BooleanZod,
  EntityZod,
  PAGINATION_PER_PAGE_DEFAULT,
  PaginationInformationZod,
  PaginationInputZod,
  SearchQueryZod,
  TextZod,
  WebURLZod,
  getDefaultCatchZod,
  getFilterArrayZod,
  getGroupByZod,
  getSortZod,
} from "./Entity.ts"
import type { Timezone } from "./I18n.ts"
import { CountryISOZod, PriceZod } from "./I18n.ts"

export const ASSOCIATION_NAME_MIN_LENGTH = 2
export const ASSOCIATION_NAME_MAX_LENGTH = 100

export const ASSOCIATION_SLUG_MAX_LENGTH = 40

/**
 * The slug a name reads as, or an empty string when the name has no letter or digit.
 */
export const getAssociationSlugSuggestion = (name: string): string => {
  return slugify(name, "").slice(0, ASSOCIATION_SLUG_MAX_LENGTH).replace(/-$/u, "")
}

/** Decides the day, the month and the year each payment of an association counts in, whoever reads them. */
export const ASSOCIATION_TIMEZONE = "Europe/Paris" satisfies Timezone

export const ASSOCIATION_STATUSES = ["active", "suspended"] as const
export type AssociationStatus = (typeof ASSOCIATION_STATUSES)[number]
export const AssociationStatusZod = z.enum(ASSOCIATION_STATUSES)

const removeWhitespace = (value: string): string => {
  return value.replaceAll(/\s/gu, "")
}

const LUHN_DOUBLED_DIGIT_MAX = 9
const LUHN_MODULUS = 10

/**
 * @see https://en.wikipedia.org/wiki/Luhn_algorithm
 */
const getIsLuhnChecksumValid = (digits: string): boolean => {
  const sum = digits
    .split("")
    .toReversed()
    .reduce((total, character, index) => {
      const digit = Number(character)
      const isDoubled = index % 2 === 1
      if (!isDoubled) {
        return total + digit
      }
      const doubledDigit = digit * 2
      return (
        total +
        (doubledDigit > LUHN_DOUBLED_DIGIT_MAX
          ? doubledDigit - LUHN_DOUBLED_DIGIT_MAX
          : doubledDigit)
      )
    }, 0)
  return sum % LUHN_MODULUS === 0
}

/**
 * The SIREN of the legal unit (9 digits) followed by the NIC of the establishment (5 digits), the whole number passing the Luhn checksum.
 *
 * @see https://fr.wikipedia.org/wiki/Syst%C3%A8me_d%27identification_du_r%C3%A9pertoire_des_%C3%A9tablissements
 */
export const SIRETZod = z.coerce
  .string<string>()
  .overwrite(removeWhitespace)
  .regex(/^\d{14}$/u)
  .refine(getIsLuhnChecksumValid)
export type SIRET = z.infer<typeof SIRETZod>

/**
 * @see https://en.wikipedia.org/wiki/International_Bank_Account_Number
 */
export const IBAN_MIN_LENGTH = 15
export const IBAN_MAX_LENGTH = 34
const IBAN_HEADER_LENGTH = 4
const IBAN_CHECKSUM_MODULUS = 97n
const IBAN_CHECKSUM_REMAINDER = 1n
const ALPHANUMERIC_RADIX = 36

/**
 * Moves the country code and check digits to the end, reads every letter as two digits (`A` is 10, `Z` is 35), and expects a remainder of 1 modulo 97.
 */
const getIsIBANChecksumValid = (iban: string): boolean => {
  const rearranged = iban.slice(IBAN_HEADER_LENGTH) + iban.slice(0, IBAN_HEADER_LENGTH)
  const digits = rearranged
    .split("")
    .map((character) => {
      return Number.parseInt(character, ALPHANUMERIC_RADIX).toString()
    })
    .join("")
  return BigInt(digits) % IBAN_CHECKSUM_MODULUS === IBAN_CHECKSUM_REMAINDER
}

export const IBANZod = z
  .string()
  .overwrite(removeWhitespace)
  .toUpperCase()
  .min(IBAN_MIN_LENGTH)
  .max(IBAN_MAX_LENGTH)
  .regex(/^[A-Z]{2}\d{2}[A-Z0-9]+$/u, { abort: true })
  .refine(getIsIBANChecksumValid)
export type IBAN = z.infer<typeof IBANZod>

/**
 * Institution code (4 letters), country code (2 letters), location code (2 letters or digits), and an optional branch code (3 letters or digits).
 *
 * @see https://en.wikipedia.org/wiki/ISO_9362
 */
export const BICZod = z
  .string()
  .overwrite(removeWhitespace)
  .toUpperCase()
  .regex(/^[A-Z]{6}[A-Z0-9]{2}(?:[A-Z0-9]{3})?$/u)
export type BIC = z.infer<typeof BICZod>

const IDENTIFIER_GROUP_LENGTH = 4

/**
 * Groups of 4 characters, the way a bank details document prints an IBAN.
 */
export const formatIBAN = (iban: IBAN): string => {
  return (iban.match(new RegExp(`.{1,${IDENTIFIER_GROUP_LENGTH}}`, "gu")) ?? []).join(" ")
}

const IBAN_MASKED_START_LENGTH = 4
const IBAN_MASKED_END_LENGTH = 3

/**
 * Keeps the country, the check digits and the last characters, enough to recognise the account without being able to use it.
 */
export const maskIBAN = (iban: IBAN): string => {
  const start = iban.slice(0, IBAN_MASKED_START_LENGTH)
  const end = iban.slice(-IBAN_MASKED_END_LENGTH)
  return `${start.padEnd(iban.length - end.length, "*")}${end}`
}

const SIREN_LENGTH = 9
const SIREN_GROUP_LENGTH = 3

/**
 * The SIREN in groups of 3 digits, then the NIC: `732 829 320 00074`.
 */
export const formatSIRET = (siret: SIRET): string => {
  const siren = siret.slice(0, SIREN_LENGTH)
  const nic = siret.slice(SIREN_LENGTH)
  const sirenGroups = siren.match(new RegExp(`\\d{${SIREN_GROUP_LENGTH}}`, "gu")) ?? []
  return [...sirenGroups, nic].join(" ")
}

export const ASSOCIATION_ADDRESS_STREET_MAX_LENGTH = 255
export const ASSOCIATION_ADDRESS_ZIP_CODE_MAX_LENGTH = 20
export const ASSOCIATION_ADDRESS_CITY_MAX_LENGTH = 100

export const AssociationAddressZod = {
  street: TextZod.min(1).max(ASSOCIATION_ADDRESS_STREET_MAX_LENGTH),
  zipCode: TextZod.min(1).max(ASSOCIATION_ADDRESS_ZIP_CODE_MAX_LENGTH),
  city: TextZod.min(1).max(ASSOCIATION_ADDRESS_CITY_MAX_LENGTH),
  countryISO: CountryISOZod,
}
export const AssociationAddressZodObject = z.object(AssociationAddressZod)
export type AssociationAddress = z.infer<typeof AssociationAddressZodObject>

/**
 * A share of an amount between 0 and 1: `0.045` is 4.5 %.
 */
export const AssociationRateZod = z.number().min(0).max(1)
export type AssociationRate = z.infer<typeof AssociationRateZod>

export const AssociationPriceZodObject = z.object({
  cents: PriceZod.cents.min(0).max(INTEGER_SIGNED_32_BIT_MAXIMUM),
  currency: PriceZod.currency,
})
export type AssociationPrice = z.infer<typeof AssociationPriceZodObject>

export const AssociationZod = {
  id: EntityZod.id,

  /** Identifies the association in every other service, so it never changes once chosen. */
  slug: z.string().trim().min(1).max(ASSOCIATION_SLUG_MAX_LENGTH).refine(getIsSlug),
  status: AssociationStatusZod,
  name: TextZod.min(ASSOCIATION_NAME_MIN_LENGTH).max(ASSOCIATION_NAME_MAX_LENGTH),
  siret: SIRETZod.nullable(),
  address: AssociationAddressZodObject.nullable(),
  logoUrl: WebURLZod.nullable(),
  primaryColor: z
    .string()
    .trim()
    .regex(/^#[\da-f]{6}$/iu)
    .nullable(),

  /** The share of each transaction STUD'RP keeps. */
  commissionRate: AssociationRateZod,

  /** The VAT rate given to the new products of the association, 0 when it is exempt. */
  defaultVatRate: AssociationRateZod,

  /** How far below zero the balance of a student member may go. */
  overdraftLimit: AssociationPriceZodObject,

  /** What a student pays the association each year to be a member. */
  membershipFee: AssociationPriceZodObject,

  /** What the association pays STUD'RP each year, waived once the commissions of the year exceed it. */
  hostingFee: AssociationPriceZodObject,
}
export const AssociationZodObject = z.object(AssociationZod)
export type Association = z.infer<typeof AssociationZodObject>

export const AssociationSummaryZodObject = z.object({
  id: AssociationZod.id,
  name: AssociationZod.name,
})
export type AssociationSummary = z.infer<typeof AssociationSummaryZodObject>

/** What whoever manages the association edits. */
export const AssociationEditableZodObject = AssociationZodObject.pick({
  name: true,
  siret: true,
  address: true,
  logoUrl: true,
  primaryColor: true,
  defaultVatRate: true,
  overdraftLimit: true,
  membershipFee: true,
})
export type AssociationEditable = z.infer<typeof AssociationEditableZodObject>

export const AssociationCreateZodObject = AssociationEditableZodObject.extend({
  slug: AssociationZod.slug,
})
export type AssociationCreate = z.infer<typeof AssociationCreateZodObject>

export const AssociationCreateOutputZodObject = z.object({ id: AssociationZod.id })
export type AssociationCreateOutput = z.infer<typeof AssociationCreateOutputZodObject>

/** The terms STUD'RP sells its service under, that only a super administrator edits. */
export const AssociationSubscriptionZodObject = AssociationZodObject.pick({
  status: true,
  commissionRate: true,
  hostingFee: true,
})
export type AssociationSubscription = z.infer<typeof AssociationSubscriptionZodObject>

export const ASSOCIATION_BANK_ACCOUNT_HOLDER_NAME_MAX_LENGTH = 100

/**
 * Where the STUD'RP MONEY team pays the share of each transaction that belongs to the association.
 */
export const AssociationBankAccountZod = {
  holderName: TextZod.min(1).max(ASSOCIATION_BANK_ACCOUNT_HOLDER_NAME_MAX_LENGTH).nullable(),
  iban: IBANZod,
  bic: BICZod.nullable(),
}
export const AssociationBankAccountZodObject = z.object(AssociationBankAccountZod)
export type AssociationBankAccount = z.infer<typeof AssociationBankAccountZodObject>

export const ASSOCIATION_SUMUP_ACCOUNT_MERCHANT_CODE_MAX_LENGTH = 100
export const ASSOCIATION_SUMUP_ACCOUNT_API_KEY_MAX_LENGTH = 500

/**
 * Where the card payments of the association are collected. An account always has an API key, which no route ever returns.
 */
export const AssociationSumupAccountZod = {
  merchantCode: TextZod.min(1).max(ASSOCIATION_SUMUP_ACCOUNT_MERCHANT_CODE_MAX_LENGTH),
}
export const AssociationSumupAccountZodObject = z.object(AssociationSumupAccountZod)
export type AssociationSumupAccount = z.infer<typeof AssociationSumupAccountZodObject>

export const AssociationSumupApiKeyZod = z
  .string()
  .trim()
  .min(1)
  .max(ASSOCIATION_SUMUP_ACCOUNT_API_KEY_MAX_LENGTH)
export type AssociationSumupApiKey = z.infer<typeof AssociationSumupApiKeyZod>

/** What only a super administrator reads and edits. */
export const AssociationBankSettingsZodObject = z.object({
  bankAccount: AssociationBankAccountZodObject.nullable(),
  sumupAccount: AssociationSumupAccountZodObject.nullable(),
})
export type AssociationBankSettings = z.infer<typeof AssociationBankSettingsZodObject>

export const AssociationBankSettingsUpdateZodObject = AssociationBankSettingsZodObject.extend({
  sumupAccount: z
    .object({
      ...AssociationSumupAccountZod,

      /** `null` keeps the stored key. */
      apiKey: AssociationSumupApiKeyZod.nullable(),
    })
    .nullable(),
})
export type AssociationBankSettingsUpdate = z.infer<typeof AssociationBankSettingsUpdateZodObject>

export const ASSOCIATION_UNIQUE_FIELDS = ["name", "slug", "siret"] as const satisfies Array<
  keyof AssociationCreate
>
export type AssociationUniqueField = (typeof ASSOCIATION_UNIQUE_FIELDS)[number]

export const AssociationConflictErrorDataZodObject = z.object({
  fields: z.array(z.enum(ASSOCIATION_UNIQUE_FIELDS)),
})
export type AssociationConflictErrorData = z.infer<typeof AssociationConflictErrorDataZodObject>

export const ASSOCIATION_SORTABLE_FIELDS = [
  "name",
  "slug",
  "status",
  "siret",
  "addressCity",
  "addressCountryISO",
] as const
export type AssociationSortableField = (typeof ASSOCIATION_SORTABLE_FIELDS)[number]

export const ASSOCIATION_GROUPABLE_FIELDS = [
  "status",
  "addressCity",
  "addressCountryISO",
] as const satisfies AssociationSortableField[]
export type AssociationGroupableField = (typeof ASSOCIATION_GROUPABLE_FIELDS)[number]

const { sortBy: AssociationSortByZod, sortDirection: AssociationSortDirectionZod } = getSortZod(
  ASSOCIATION_SORTABLE_FIELDS,
  "name",
)

export const AssociationSearchFiltersZod = {
  status: getFilterArrayZod(AssociationStatusZod),
  addressCountryISO: getFilterArrayZod(CountryISOZod),

  /** Only filters for a super administrator, who alone knows the bank accounts. */
  hasBankAccount: getFilterArrayZod(BooleanZod),
}
export const AssociationSearchFiltersZodObject = z.object(AssociationSearchFiltersZod)
export type AssociationSearchFilters = z.infer<typeof AssociationSearchFiltersZodObject>

export const AssociationSearchQueryZod = {
  query: getDefaultCatchZod(SearchQueryZod, null),
  page: getDefaultCatchZod(PaginationInputZod.page, 1),
  perPage: getDefaultCatchZod(PaginationInputZod.perPage, PAGINATION_PER_PAGE_DEFAULT),
  sortBy: AssociationSortByZod,
  sortDirection: AssociationSortDirectionZod,
  groupBy: getGroupByZod(ASSOCIATION_GROUPABLE_FIELDS),
  ...AssociationSearchFiltersZod,
}
export const AssociationSearchQueryZodObject = z.object(AssociationSearchQueryZod)
export type AssociationSearchQuery = z.infer<typeof AssociationSearchQueryZodObject>

export const AssociationSearchOutputZodObject = z.object({
  items: z.array(AssociationZodObject),
  totalItems: PaginationInformationZod.totalItems,
  perPage: PaginationInputZod.perPage,
})
export type AssociationSearchOutput = z.infer<typeof AssociationSearchOutputZodObject>
