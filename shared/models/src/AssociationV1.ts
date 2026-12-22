import { INTEGER_SIGNED_32_BIT_MAXIMUM } from "@repo/utils/math"
import * as z from "zod"
import type {
  Association,
  AssociationBankSettings,
  AssociationCreate,
  AssociationEditable,
  AssociationStatus,
  AssociationSubscription,
  AssociationSumupAccount,
} from "./Association.ts"
import {
  AssociationBankAccountZod,
  AssociationSumupAccountZod,
  AssociationSumupApiKeyZod,
  AssociationZod,
  formatIBAN,
  maskIBAN,
} from "./Association.ts"
import { BooleanZod, PAGINATION_PER_PAGE_MAX, PaginationInputZod } from "./Entity.ts"
import type { Price } from "./I18n.ts"
import { CURRENCY_DEFAULT } from "./I18n.ts"

/**
 * The contract between the services decides this value, and every other shape of this file.
 *
 * @see https://github.com/STUD-RP/api-gateway/blob/main/contracts/admin.openapi.yaml
 */
export const PAGINATION_V1_PAGE_SIZE_DEFAULT = 20

export const PaginationInputV1ZodObject = z.object({
  page: PaginationInputZod.page,
  pageSize: z.coerce
    .number<number>()
    .int()
    .min(1)
    .max(PAGINATION_PER_PAGE_MAX)
    .default(PAGINATION_V1_PAGE_SIZE_DEFAULT),
})
export type PaginationInputV1 = z.infer<typeof PaginationInputV1ZodObject>

export const PaginationV1ZodObject = z.object({
  page: z.int(),
  pageSize: z.int(),
  totalItems: z.int(),
  totalPages: z.int(),
})
export type PaginationV1 = z.infer<typeof PaginationV1ZodObject>

export const getPaginationV1 = (
  input: PaginationInputV1 & Pick<PaginationV1, "totalItems">,
): PaginationV1 => {
  const { page, pageSize, totalItems } = input
  return { page, pageSize, totalItems, totalPages: Math.ceil(totalItems / pageSize) }
}

const STATUS_BY_STATUS_V1 = {
  ACTIVE: "active",
  SUSPENDED: "suspended",
} as const satisfies Record<string, AssociationStatus>

export const AssociationStatusV1Zod = z.enum(["ACTIVE", "SUSPENDED"])
export type AssociationStatusV1 = z.infer<typeof AssociationStatusV1Zod>

export const STATUS_V1_BY_STATUS = {
  active: "ACTIVE",
  suspended: "SUSPENDED",
} as const satisfies Record<AssociationStatus, AssociationStatusV1>

/** Never negative and in euros, like the prices of an association. */
const AssociationCentsV1Zod = z.int().min(0).max(INTEGER_SIGNED_32_BIT_MAXIMUM)

export const AssociationSettingsV1ZodObject = z.object({
  commissionRate: AssociationZod.commissionRate,
  defaultVatRate: AssociationZod.defaultVatRate,
  overdraftLimitCents: AssociationCentsV1Zod,
  membershipFeeCents: AssociationCentsV1Zod,
  hostingFeeCents: AssociationCentsV1Zod,
})
export type AssociationSettingsV1 = z.infer<typeof AssociationSettingsV1ZodObject>

export const getAssociationSettingsV1 = (association: Association): AssociationSettingsV1 => {
  const { commissionRate, defaultVatRate, overdraftLimit, membershipFee, hostingFee } = association
  return {
    commissionRate,
    defaultVatRate,
    overdraftLimitCents: overdraftLimit.cents,
    membershipFeeCents: membershipFee.cents,
    hostingFeeCents: hostingFee.cents,
  }
}

export const AssociationBrandingV1ZodObject = z
  .object({
    logoUrl: AssociationZod.logoUrl.unwrap(),
    primaryColor: AssociationZod.primaryColor.unwrap(),
  })
  .partial()
export type AssociationBrandingV1 = z.infer<typeof AssociationBrandingV1ZodObject>

export const AssociationV1ZodObject = z.object({
  slug: AssociationZod.slug,
  displayName: AssociationZod.name,
  status: AssociationStatusV1Zod,
  branding: AssociationBrandingV1ZodObject,
  settings: AssociationSettingsV1ZodObject,
  createdAt: z.date(),
})
export type AssociationV1 = z.infer<typeof AssociationV1ZodObject>

export const getAssociationV1 = (
  association: Association & Pick<AssociationV1, "createdAt">,
): AssociationV1 => {
  const { slug, name, status, logoUrl, primaryColor, createdAt } = association
  return {
    slug,
    displayName: name,
    status: STATUS_V1_BY_STATUS[status],
    branding: { logoUrl: logoUrl ?? undefined, primaryColor: primaryColor ?? undefined },
    settings: getAssociationSettingsV1(association),
    createdAt,
  }
}

export const AssociationPageV1ZodObject = z.object({
  data: z.array(AssociationV1ZodObject),
  pagination: PaginationV1ZodObject,
})
export type AssociationPageV1 = z.infer<typeof AssociationPageV1ZodObject>

export const AssociationUpdateV1ZodObject = z
  .object({
    displayName: AssociationV1ZodObject.shape.displayName,
    status: AssociationV1ZodObject.shape.status,
    branding: AssociationBrandingV1ZodObject,
    settings: AssociationSettingsV1ZodObject.partial(),
  })
  .partial()
  .refine((association) => {
    return Object.keys(association).length > 0
  }, "Expected at least one field.")
export type AssociationUpdateV1 = z.infer<typeof AssociationUpdateV1ZodObject>

const getPrice = (cents: number | undefined): Price | undefined => {
  return cents == null ? undefined : { cents, currency: CURRENCY_DEFAULT }
}

/** A field left out by the caller is `undefined`. */
export const getAssociationChangesFromV1 = (
  association: AssociationUpdateV1,
): Partial<AssociationEditable & AssociationSubscription> => {
  const { displayName, status, branding, settings } = association
  return {
    name: displayName,
    status: status == null ? undefined : STATUS_BY_STATUS_V1[status],
    logoUrl: branding?.logoUrl,
    primaryColor: branding?.primaryColor,
    commissionRate: settings?.commissionRate,
    defaultVatRate: settings?.defaultVatRate,
    overdraftLimit: getPrice(settings?.overdraftLimitCents),
    membershipFee: getPrice(settings?.membershipFeeCents),
    hostingFee: getPrice(settings?.hostingFeeCents),
  }
}

export const AssociationCreateV1ZodObject = z.object({
  slug: AssociationV1ZodObject.shape.slug,
  displayName: AssociationV1ZodObject.shape.displayName,
  branding: AssociationBrandingV1ZodObject.optional(),
  settings: AssociationSettingsV1ZodObject.partial().optional(),
})
export type AssociationCreateV1 = z.infer<typeof AssociationCreateV1ZodObject>

const PRICE_FREE = { cents: 0, currency: CURRENCY_DEFAULT } as const satisfies Price

/** The terms of the subscription left out by the caller are `undefined`. */
export const getAssociationCreateFromV1 = (
  association: AssociationCreateV1,
): AssociationCreate & Partial<Pick<AssociationSubscription, "commissionRate" | "hostingFee">> => {
  const {
    logoUrl = null,
    primaryColor = null,
    defaultVatRate = 0,
    overdraftLimit = PRICE_FREE,
    membershipFee = PRICE_FREE,
    commissionRate,
    hostingFee,
  } = getAssociationChangesFromV1(association)
  return {
    slug: association.slug,
    name: association.displayName,
    siret: null,
    address: null,
    logoUrl,
    primaryColor,
    defaultVatRate,
    overdraftLimit,
    membershipFee,
    commissionRate,
    hostingFee,
  }
}

export const AssociationBankSettingsV1ZodObject = z.object({
  iban: AssociationBankAccountZod.iban,
  sumupMerchantCode: AssociationSumupAccountZod.merchantCode,
  sumupApiKey: AssociationSumupApiKeyZod,
})
export type AssociationBankSettingsV1 = z.infer<typeof AssociationBankSettingsV1ZodObject>

/** What only the STUD'RP MONEY service reads, to split a payment. */
export const AssociationPaymentSettingsV1ZodObject = AssociationBankSettingsV1ZodObject.extend({
  commissionRate: AssociationSettingsV1ZodObject.shape.commissionRate,
})
export type AssociationPaymentSettingsV1 = z.infer<typeof AssociationPaymentSettingsV1ZodObject>

export const AssociationBankSettingsMaskedV1ZodObject = z.object({
  iban: z.string(),
  sumupMerchantCode: z.string(),
  sumupApiKeySet: BooleanZod,
  updatedAt: z.date().optional(),
})
export type AssociationBankSettingsMaskedV1 = z.infer<
  typeof AssociationBankSettingsMaskedV1ZodObject
>

const MERCHANT_CODE_MASKED_START_LENGTH = 4

const maskMerchantCode = (merchantCode: AssociationSumupAccount["merchantCode"]): string => {
  return `${merchantCode.slice(0, MERCHANT_CODE_MASKED_START_LENGTH)}****`
}

export interface GetAssociationBankSettingsMaskedV1Input extends AssociationBankSettings {
  updatedAt: Date | null
}

/** The contract has no `null` for an account that is not set yet, so it reads as an empty text. */
export const getAssociationBankSettingsMaskedV1 = (
  input: GetAssociationBankSettingsMaskedV1Input,
): AssociationBankSettingsMaskedV1 => {
  const { bankAccount, sumupAccount, updatedAt } = input
  return {
    iban: bankAccount == null ? "" : formatIBAN(maskIBAN(bankAccount.iban)),
    sumupMerchantCode: sumupAccount == null ? "" : maskMerchantCode(sumupAccount.merchantCode),
    sumupApiKeySet: sumupAccount != null,
    updatedAt: updatedAt ?? undefined,
  }
}
